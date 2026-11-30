import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth, writeAuditLog, getClientIp } from "../../../../lib/auth";
import { canUserAccessChat, canUserManageChat } from "../../../../lib/chat-sync";
import { prisma } from "../../../../lib/prisma";
import { emitToRoom } from "../../../../lib/realtime";

export async function GET(
  _req: NextRequest,
  { params }: { params: { roomId: string } }
) {
  const auth = await requireApiAuth();
  if ("errorResponse" in auth) return auth.errorResponse;
  const { user } = auth;

  const allowed = await canUserAccessChat(user, params.roomId);
  if (!allowed) {
    return NextResponse.json(
      { error: "Sizda ushbu chat xonasiga kirish huquqi yo‘q." },
      { status: 403 }
    );
  }

  const room = await prisma.chatRoom.findUnique({
    where: { id: params.roomId },
    include: {
      subject: true,
      group: {
        include: {
          course: {
            include: {
              department: {
                include: {
                  faculty: {
                    include: { institution: true },
                  },
                },
              },
            },
          },
        },
      },
      teacher: {
        include: {
          user: {
            select: {
              id: true,
              fullName: true,
              username: true,
              avatarUrl: true,
              lastActiveAt: true,
            },
          },
        },
      },
      members: {
        orderBy: [{ memberRole: "desc" }, { joinedAt: "asc" }],
        include: {
          user: {
            select: {
              id: true,
              fullName: true,
              username: true,
              avatarUrl: true,
              role: true,
              isBlocked: true,
              lastActiveAt: true,
              student: { select: { id: true, studentCode: true } },
              teacher: { select: { id: true, title: true } },
            },
          },
        },
      },
    },
  });

  if (!room) {
    return NextResponse.json({ error: "Chat xonasi topilmadi." }, { status: 404 });
  }

  const canManage = await canUserManageChat(user, params.roomId);

  return NextResponse.json({
    room: {
      id: room.id,
      name: room.name,
      description: room.description,
      isCustomTitle: room.isCustomTitle,
      group: room.group,
      subject: room.subject,
      teacher: room.teacher,
      members: room.members,
      canManage,
      canManageStudents:
        user.role === "ADMIN" || (canManage && user.teacherCanManageStudents),
    },
  });
}

const updateRoomSchema = z.object({
  name: z.string().trim().min(2, "Chat nomi kamida 2 belgi bo‘lsin").max(120).optional(),
  description: z.string().trim().max(500).nullable().optional(),
  removeMemberUserId: z.string().optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: { roomId: string } }
) {
  const auth = await requireApiAuth();
  if ("errorResponse" in auth) return auth.errorResponse;
  const { user } = auth;

  const canManage = await canUserManageChat(user, params.roomId);
  if (!canManage) {
    return NextResponse.json(
      { error: "Chat sozlamalarini faqat biriktirilgan o‘qituvchi yoki admin o‘zgartira oladi." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const parsed = updateRoomSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Noto‘g‘ri ma'lumot" },
        { status: 400 }
      );
    }

    const { name, description, removeMemberUserId } = parsed.data;

    if (removeMemberUserId) {
      if (user.role !== "ADMIN" && !user.teacherCanManageStudents) {
        return NextResponse.json(
          { error: "A'zolarni boshqarish uchun admin ruxsati talab qilinadi." },
          { status: 403 }
        );
      }
      await prisma.chatMember.deleteMany({
        where: {
          chatRoomId: params.roomId,
          userId: removeMemberUserId,
          memberRole: "STUDENT",
        },
      });
    }

    const updated = await prisma.chatRoom.update({
      where: { id: params.roomId },
      data: {
        ...(name !== undefined ? { name, isCustomTitle: true } : {}),
        ...(description !== undefined ? { description } : {}),
      },
    });

    await writeAuditLog({
      actorId: user.id,
      action: "CHAT_ROOM_UPDATED",
      entityType: "CHAT_ROOM",
      entityId: params.roomId,
      details: `Chat yangilandi: ${updated.name}`,
      ipAddress: getClientIp(req),
    });

    emitToRoom(params.roomId, "room:updated", {
      roomId: updated.id,
      name: updated.name,
      description: updated.description,
    });

    return NextResponse.json({ room: updated });
  } catch (err) {
    console.error("Chat update error:", err);
    return NextResponse.json({ error: "Chatni yangilashda xato." }, { status: 500 });
  }
}
