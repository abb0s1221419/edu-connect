import { NextResponse } from "next/server";
import { requireApiAuth } from "../../../../lib/auth";
import { prisma } from "../../../../lib/prisma";

export async function GET() {
  const auth = await requireApiAuth(["TEACHER"]);
  if ("errorResponse" in auth) return auth.errorResponse;
  const { user } = auth;

  if (!user.teacherId) {
    return NextResponse.json({ error: "O‘qituvchi profili topilmadi" }, { status: 404 });
  }

  const assignments = await prisma.teacherAssignment.findMany({
    where: { teacherId: user.teacherId },
    include: {
      subject: true,
      chatRoom: {
        select: {
          id: true,
          name: true,
          description: true,
          lastMessageAt: true,
          _count: { select: { messages: true, members: true } },
        },
      },
      group: {
        include: {
          course: {
            include: {
              department: {
                include: {
                  faculty: { include: { institution: true } },
                },
              },
            },
          },
          studentAssignments: {
            where: { isActive: true },
            include: {
              student: {
                include: {
                  user: {
                    select: {
                      id: true,
                      fullName: true,
                      username: true,
                      avatarUrl: true,
                      phone: true,
                      email: true,
                      lastActiveAt: true,
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  return NextResponse.json({
    canManageStudents: user.teacherCanManageStudents,
    assignments,
  });
}
