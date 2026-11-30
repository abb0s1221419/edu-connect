import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getCurrentUser,
  hashPassword,
  requireApiAuth,
  verifyPassword,
  writeAuditLog,
  getClientIp,
} from "../../../../lib/auth";
import { prisma } from "../../../../lib/prisma";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Avtorizatsiya talab qilinadi" }, { status: 401 });
  }

  const fullUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: {
      id: true,
      username: true,
      email: true,
      fullName: true,
      phone: true,
      avatarUrl: true,
      role: true,
      lastLoginAt: true,
      createdAt: true,
      student: {
        include: {
          groupAssignments: {
            where: { isActive: true },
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
                },
              },
            },
          },
        },
      },
      teacher: {
        select: {
          id: true,
          employeeCode: true,
          title: true,
          specialization: true,
          canManageStudents: true,
          bio: true,
        },
      },
    },
  });

  return NextResponse.json({ user: fullUser });
}

const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().max(30).nullable().optional(),
  email: z.string().trim().email("Email noto‘g‘ri").nullable().optional().or(z.literal("")),
  avatarUrl: z.string().trim().max(300).nullable().optional(),
  bio: z.string().trim().max(400).nullable().optional(),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(6, "Yangi parol kamida 6 belgidan iborat bo‘lishi kerak").max(128).optional(),
});

export async function PATCH(req: NextRequest) {
  const auth = await requireApiAuth();
  if ("errorResponse" in auth) return auth.errorResponse;
  const { user } = auth;

  try {
    const body = await req.json();
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Ma'lumotlar noto‘g‘ri" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const updateData: Record<string, unknown> = {};

    if (data.fullName !== undefined) updateData.fullName = data.fullName;
    if (data.phone !== undefined) updateData.phone = data.phone || null;
    if (data.email !== undefined) updateData.email = data.email ? data.email.toLowerCase() : null;
    if (data.avatarUrl !== undefined) updateData.avatarUrl = data.avatarUrl;

    if (data.newPassword) {
      if (!data.currentPassword) {
        return NextResponse.json(
          { error: "Parolni o‘zgartirish uchun joriy parolni kiriting." },
          { status: 400 }
        );
      }
      const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
      if (!dbUser || !(await verifyPassword(data.currentPassword, dbUser.passwordHash))) {
        return NextResponse.json({ error: "Joriy parol noto‘g‘ri." }, { status: 400 });
      }
      updateData.passwordHash = await hashPassword(data.newPassword);
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: updateData,
      select: {
        id: true,
        username: true,
        email: true,
        fullName: true,
        phone: true,
        avatarUrl: true,
        role: true,
      },
    });

    if (data.bio !== undefined) {
      if (user.studentId) {
        await prisma.student.update({
          where: { id: user.studentId },
          data: { bio: data.bio },
        });
      }
      if (user.teacherId) {
        await prisma.teacher.update({
          where: { id: user.teacherId },
          data: { bio: data.bio },
        });
      }
    }

    await writeAuditLog({
      actorId: user.id,
      action: "PROFILE_UPDATED",
      entityType: "USER",
      entityId: user.id,
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ user: updated });
  } catch (err) {
    console.error("Profile update error:", err);
    return NextResponse.json({ error: "Profilni yangilashda xato yuz berdi." }, { status: 500 });
  }
}
