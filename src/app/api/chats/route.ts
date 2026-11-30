import { NextResponse } from "next/server";
import { requireApiAuth } from "../../../lib/auth";
import { prisma } from "../../../lib/prisma";

export async function GET() {
  const auth = await requireApiAuth();
  if ("errorResponse" in auth) return auth.errorResponse;
  const { user } = auth;

  let whereClause: Record<string, unknown> = { isArchived: false };

  if (user.role === "TEACHER") {
    whereClause = {
      isArchived: false,
      OR: [
        ...(user.teacherId ? [{ teacherId: user.teacherId }] : []),
        { members: { some: { userId: user.id, memberRole: "TEACHER" } } },
      ],
    };
  } else if (user.role === "STUDENT") {
    if (!user.studentId) {
      return NextResponse.json({ rooms: [] });
    }
    const activeGroup = await prisma.studentGroupAssignment.findFirst({
      where: { studentId: user.studentId, isActive: true },
      select: { groupId: true },
    });
    if (!activeGroup) {
      return NextResponse.json({ rooms: [] });
    }
    whereClause = {
      isArchived: false,
      groupId: activeGroup.groupId,
      members: { some: { userId: user.id } },
    };
  }

  const rooms = await prisma.chatRoom.findMany({
    where: whereClause,
    orderBy: [{ lastMessageAt: "desc" }, { createdAt: "desc" }],
    take: user.role === "ADMIN" ? 80 : 100,
    include: {
      subject: { select: { id: true, name: true, code: true } },
      group: {
        select: {
          id: true,
          name: true,
          course: {
            select: {
              id: true,
              name: true,
              department: {
                select: {
                  id: true,
                  name: true,
                  faculty: {
                    select: {
                      id: true,
                      name: true,
                      institution: { select: { id: true, name: true, type: true } },
                    },
                  },
                },
              },
            },
          },
        },
      },
      teacher: {
        include: {
          user: { select: { id: true, fullName: true, avatarUrl: true } },
        },
      },
      members: {
        where: { userId: user.id },
        select: { lastReadAt: true, canManage: true, memberRole: true },
      },
      messages: {
        where: { isDeleted: false },
        orderBy: { createdAt: "desc" },
        take: 1,
        include: {
          sender: { select: { id: true, fullName: true } },
          attachments: { select: { fileType: true } },
        },
      },
      _count: { select: { members: true } },
    },
  });

  // Compute unread counts efficiently (skip extra queries if user has no membership row, e.g., Admin)
  const enriched = await Promise.all(
    rooms.map(async (room) => {
      const myMembership = room.members[0];
      let unreadCount = 0;
      if (myMembership) {
        const lastReadAt = myMembership.lastReadAt ?? new Date(0);
        unreadCount = await prisma.message.count({
          where: {
            chatRoomId: room.id,
            isDeleted: false,
            senderId: { not: user.id },
            createdAt: { gt: lastReadAt },
          },
        });
      }

      const lastMsg = room.messages[0] ?? null;
      return {
        id: room.id,
        name: room.name,
        description: room.description,
        group: room.group,
        subject: room.subject,
        teacher: room.teacher
          ? {
              id: room.teacher.id,
              userId: room.teacher.user.id,
              fullName: room.teacher.user.fullName,
              avatarUrl: room.teacher.user.avatarUrl,
              title: room.teacher.title,
            }
          : null,
        memberCount: room._count.members,
        unreadCount,
        canManage:
          user.role === "ADMIN" ||
          (user.role === "TEACHER" && room.teacher?.userId === user.id),
        lastMessage: lastMsg
          ? {
              id: lastMsg.id,
              type: lastMsg.type,
              content:
                lastMsg.type === "IMAGE" && !lastMsg.content
                  ? "📷 Rasm"
                  : lastMsg.content,
              senderName: lastMsg.sender.fullName,
              createdAt: lastMsg.createdAt,
            }
          : null,
        lastMessageAt: room.lastMessageAt,
      };
    })
  );

  return NextResponse.json({ rooms: enriched });
}
