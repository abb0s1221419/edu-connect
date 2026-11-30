import { NextResponse } from "next/server";
import { requireApiAuth } from "../../../../lib/auth";
import { prisma } from "../../../../lib/prisma";

export async function GET() {
  const auth = await requireApiAuth(["STUDENT"]);
  if ("errorResponse" in auth) return auth.errorResponse;
  const { user } = auth;

  if (!user.studentId) {
    return NextResponse.json({ error: "Talaba profili topilmadi" }, { status: 404 });
  }

  const assignment = await prisma.studentGroupAssignment.findFirst({
    where: { studentId: user.studentId, isActive: true },
    include: {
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
                      lastActiveAt: true,
                    },
                  },
                },
              },
            },
          },
          teacherAssignments: {
            include: {
              subject: true,
              teacher: {
                include: {
                  user: {
                    select: {
                      id: true,
                      fullName: true,
                      avatarUrl: true,
                    },
                  },
                },
              },
              chatRoom: {
                select: {
                  id: true,
                  name: true,
                  description: true,
                  lastMessageAt: true,
                  _count: { select: { messages: true, members: true } },
                },
              },
            },
          },
        },
      },
    },
  });

  return NextResponse.json({
    groupAssignment: assignment,
  });
}
