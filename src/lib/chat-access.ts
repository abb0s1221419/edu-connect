import { prisma } from "@/lib/prisma";
import type { AuthenticatedUser } from "@/lib/session-core";

export async function canUserAccessChat(
  user: AuthenticatedUser,
  chatRoomId: string
): Promise<boolean> {
  const room = await prisma.chatRoom.findUnique({
    where: { id: chatRoomId },
    include: {
      teacher: { select: { userId: true } },
    },
  });
  if (!room || room.isArchived) return false;

  if (user.role === "ADMIN") return true;

  if (user.role === "TEACHER") {
    if (room.teacher?.userId === user.id) return true;
    const member = await prisma.chatMember.findUnique({
      where: { chatRoomId_userId: { chatRoomId, userId: user.id } },
    });
    return Boolean(member && member.memberRole === "TEACHER");
  }

  if (user.role === "STUDENT") {
    if (!user.studentId) return false;
    const [member, groupAssignment] = await Promise.all([
      prisma.chatMember.findUnique({
        where: { chatRoomId_userId: { chatRoomId, userId: user.id } },
      }),
      prisma.studentGroupAssignment.findFirst({
        where: {
          studentId: user.studentId,
          groupId: room.groupId,
          isActive: true,
        },
      }),
    ]);
    return Boolean(member && groupAssignment);
  }

  return false;
}

export async function canUserManageChat(
  user: AuthenticatedUser,
  chatRoomId: string
): Promise<boolean> {
  if (user.role === "ADMIN") return true;
  if (user.role !== "TEACHER") return false;

  const room = await prisma.chatRoom.findUnique({
    where: { id: chatRoomId },
    include: { teacher: { select: { userId: true } } },
  });
  if (!room || room.isArchived) return false;

  return room.teacher?.userId === user.id;
}
