import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "../../../../../lib/auth";
import { canUserAccessChat } from "../../../../../lib/chat-sync";
import { prisma } from "../../../../../lib/prisma";
import { emitToRoom, emitToUser } from "../../../../../lib/realtime";

export async function GET(
  req: NextRequest,
  { params }: { params: { roomId: string } }
) {
  const auth = await requireApiAuth();
  if ("errorResponse" in auth) return auth.errorResponse;
  const { user } = auth;

  const allowed = await canUserAccessChat(user, params.roomId);
  if (!allowed) {
    return NextResponse.json(
      { error: "Sizda ushbu chat xabarlarini ko‘rish huquqi yo‘q." },
      { status: 403 }
    );
  }

  const limitParam = Number(req.nextUrl.searchParams.get("limit")) || 80;
  const limit = Math.min(Math.max(limitParam, 1), 200);

  const messages = await prisma.message.findMany({
    where: { chatRoomId: params.roomId },
    orderBy: { createdAt: "desc" },
    take: limit,
    include: {
      sender: {
        select: {
          id: true,
          fullName: true,
          username: true,
          avatarUrl: true,
          role: true,
        },
      },
      attachments: true,
    },
  });

  // Update lastReadAt for member
  await prisma.chatMember
    .updateMany({
      where: { chatRoomId: params.roomId, userId: user.id },
      data: { lastReadAt: new Date() },
    })
    .catch(() => {});

  const ordered = messages.reverse().map((m) => ({
    ...m,
    content: m.isDeleted ? "Ushbu xabar o‘chirildi" : m.content,
    attachments: m.isDeleted ? [] : m.attachments,
  }));

  return NextResponse.json({ messages: ordered });
}

const createMessageSchema = z.object({
  type: z.enum(["TEXT", "IMAGE"]).default("TEXT"),
  content: z.string().trim().max(4000).optional(),
  attachment: z
    .object({
      fileUrl: z.string().min(1),
      fileName: z.string().min(1),
      mimeType: z.string().min(1),
      fileSize: z.number().int().positive(),
    })
    .optional(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: { roomId: string } }
) {
  const auth = await requireApiAuth();
  if ("errorResponse" in auth) return auth.errorResponse;
  const { user } = auth;

  const allowed = await canUserAccessChat(user, params.roomId);
  if (!allowed) {
    return NextResponse.json(
      { error: "Sizda ushbu chatga xabar yuborish huquqi yo‘q." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const parsed = createMessageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Xabar formati noto‘g‘ri." },
        { status: 400 }
      );
    }

    const { type, content, attachment } = parsed.data;

    if (type === "TEXT" && (!content || content.length === 0)) {
      return NextResponse.json({ error: "Bo‘sh xabar yuborib bo‘lmaydi." }, { status: 400 });
    }
    if (type === "IMAGE" && !attachment) {
      return NextResponse.json({ error: "Rasm ilova qilinishi shart." }, { status: 400 });
    }
    if (attachment && !attachment.fileUrl.startsWith("/api/files/")) {
      return NextResponse.json({ error: "Rasm manzili yaroqsiz." }, { status: 400 });
    }

    const now = new Date();
    const message = await prisma.message.create({
      data: {
        chatRoomId: params.roomId,
        senderId: user.id,
        type,
        content: content || null,
        ...(attachment
          ? {
              attachments: {
                create: {
                  fileType: "IMAGE",
                  fileName: attachment.fileName,
                  fileUrl: attachment.fileUrl,
                  mimeType: attachment.mimeType,
                  fileSize: attachment.fileSize,
                },
              },
            }
          : {}),
      },
      include: {
        sender: {
          select: {
            id: true,
            fullName: true,
            username: true,
            avatarUrl: true,
            role: true,
          },
        },
        attachments: true,
      },
    });

    await Promise.all([
      prisma.chatRoom.update({
        where: { id: params.roomId },
        data: { lastMessageAt: now },
      }),
      prisma.chatMember.updateMany({
        where: { chatRoomId: params.roomId, userId: user.id },
        data: { lastReadAt: now },
      }),
      prisma.user.update({
        where: { id: user.id },
        data: { lastActiveAt: now },
      }),
    ]);

    // Broadcast real-time message to room
    emitToRoom(params.roomId, "message:new", message);

    // Notify other room members for unread badge & notifications
    const room = await prisma.chatRoom.findUnique({
      where: { id: params.roomId },
      select: {
        name: true,
        members: {
          where: { userId: { not: user.id } },
          select: { userId: true, memberRole: true },
        },
      },
    });

    if (room && room.members.length > 0) {
      const preview =
        type === "IMAGE"
          ? `${user.fullName} rasm yubordi`
          : `${user.fullName}: ${(content || "").slice(0, 80)}`;

      await prisma.notification.createMany({
        data: room.members.map((m) => ({
          userId: m.userId,
          title: room.name,
          body: preview,
          type: "MESSAGE",
          linkUrl:
            m.memberRole === "TEACHER"
              ? `/teacher/chats/${params.roomId}`
              : `/student/chats/${params.roomId}`,
        })),
      });

      for (const m of room.members) {
        emitToUser(m.userId, "room:unread", {
          roomId: params.roomId,
          senderId: user.id,
          senderName: user.fullName,
          preview,
          roomName: room.name,
        });
      }
    }

    return NextResponse.json({ message }, { status: 201 });
  } catch (err) {
    console.error("Send message error:", err);
    return NextResponse.json({ error: "Xabar yuborishda xato yuz berdi." }, { status: 500 });
  }
}
