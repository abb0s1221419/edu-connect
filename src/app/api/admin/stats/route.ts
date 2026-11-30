import { NextResponse } from "next/server";
import { requireApiAuth } from "../../../../lib/auth";
import { prisma } from "../../../../lib/prisma";

export async function GET() {
  const auth = await requireApiAuth(["ADMIN"]);
  if ("errorResponse" in auth) return auth.errorResponse;

  const activeCutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const [
    totalStudents,
    totalTeachers,
    totalGroups,
    totalSubjects,
    totalChatRooms,
    activeUsers,
    totalMessages,
    blockedUsers,
    totalInstitutions,
    recentLogs,
    topChatRooms,
  ] = await Promise.all([
    prisma.student.count(),
    prisma.teacher.count(),
    prisma.group.count(),
    prisma.subject.count(),
    prisma.chatRoom.count({ where: { isArchived: false } }),
    prisma.user.count({
      where: { isActive: true, isBlocked: false, lastActiveAt: { gte: activeCutoff } },
    }),
    prisma.message.count({ where: { isDeleted: false } }),
    prisma.user.count({ where: { isBlocked: true } }),
    prisma.institution.count(),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 25,
      include: {
        actor: { select: { id: true, fullName: true, username: true, role: true } },
      },
    }),
    prisma.chatRoom.findMany({
      where: { isArchived: false },
      take: 8,
      orderBy: { messages: { _count: "desc" } },
      include: {
        group: { select: { name: true } },
        subject: { select: { name: true } },
        teacher: { include: { user: { select: { fullName: true } } } },
        _count: { select: { messages: true, members: true } },
      },
    }),
  ]);

  return NextResponse.json({
    stats: {
      totalStudents,
      totalTeachers,
      totalGroups,
      totalSubjects,
      totalChatRooms,
      activeUsers,
      totalMessages,
      blockedUsers,
      totalInstitutions,
    },
    recentLogs,
    topChatRooms,
  });
}
