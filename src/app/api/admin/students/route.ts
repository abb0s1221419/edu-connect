import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { hashPassword, requireApiAuth, writeAuditLog, getClientIp } from "../../../../lib/auth";
import { syncStudentGroupMembership } from "../../../../lib/chat-sync";
import { prisma } from "../../../../lib/prisma";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(["ADMIN"]);
  if ("errorResponse" in auth) return auth.errorResponse;

  const search = req.nextUrl.searchParams.get("q")?.trim() || "";
  const groupId = req.nextUrl.searchParams.get("groupId")?.trim() || "";
  const page = Math.max(1, Number(req.nextUrl.searchParams.get("page")) || 1);
  const limit = Math.min(200, Math.max(10, Number(req.nextUrl.searchParams.get("limit")) || 50));

  const where = {
    ...(search
      ? {
          OR: [
            { studentCode: { contains: search } },
            { user: { fullName: { contains: search } } },
            { user: { username: { contains: search } } },
          ],
        }
      : {}),
    ...(groupId
      ? {
          groupAssignments: {
            some: { groupId, isActive: true },
          },
        }
      : {}),
  };

  const [total, students] = await Promise.all([
    prisma.student.count({ where }),
    prisma.student.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        user: {
          select: {
            id: true,
            username: true,
            email: true,
            fullName: true,
            phone: true,
            avatarUrl: true,
            isActive: true,
            isBlocked: true,
            lastLoginAt: true,
          },
        },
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
    }),
  ]);

  return NextResponse.json({
    students,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  });
}

const createStudentSchema = z.object({
  fullName: z.string().trim().min(2, "F.I.Sh kiritilishi shart").max(120),
  username: z.string().trim().min(3, "Login kamida 3 belgi bo‘lsin").max(60),
  password: z.string().min(6, "Parol kamida 6 belgi bo‘lsin").max(128),
  studentCode: z.string().trim().min(2, "Talaba ID kodi shart").max(40),
  email: z.string().trim().email().optional().or(z.literal("")),
  phone: z.string().trim().max(30).optional(),
  groupId: z.string().optional().nullable(),
  enrollmentYear: z.number().int().optional(),
});

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(["ADMIN"]);
  if ("errorResponse" in auth) return auth.errorResponse;
  const { user } = auth;

  try {
    const body = await req.json();
    const parsed = createStudentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Ma'lumotlar noto‘g‘ri" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const username = d.username.toLowerCase();

    const exists = await prisma.user.findUnique({ where: { username } });
    if (exists) {
      return NextResponse.json({ error: "Bu login band. Boshqa login kiriting." }, { status: 409 });
    }

    const codeExists = await prisma.student.findUnique({ where: { studentCode: d.studentCode } });
    if (codeExists) {
      return NextResponse.json({ error: "Bu talaba ID kodi allaqachon mavjud." }, { status: 409 });
    }

    const passwordHash = await hashPassword(d.password);

    const created = await prisma.user.create({
      data: {
        username,
        email: d.email ? d.email.toLowerCase() : null,
        passwordHash,
        fullName: d.fullName,
        phone: d.phone || null,
        role: "STUDENT",
        student: {
          create: {
            studentCode: d.studentCode,
            enrollmentYear: d.enrollmentYear ?? new Date().getFullYear(),
          },
        },
      },
      include: { student: true },
    });

    if (d.groupId && created.student) {
      await syncStudentGroupMembership(created.student.id, d.groupId);
    }

    await writeAuditLog({
      actorId: user.id,
      action: "STUDENT_CREATED",
      entityType: "STUDENT",
      entityId: created.student?.id ?? created.id,
      details: `Talaba yaratildi: ${d.fullName} (${username})`,
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ student: created.student, user: created }, { status: 201 });
  } catch (err) {
    console.error("Create student error:", err);
    return NextResponse.json({ error: "Talaba yaratishda xatolik." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireApiAuth(["ADMIN"]);
  if ("errorResponse" in auth) return auth.errorResponse;
  const { user } = auth;

  try {
    const body = await req.json();
    const { id, fullName, phone, email, studentCode, groupId } = body as {
      id: string;
      fullName?: string;
      phone?: string | null;
      email?: string | null;
      studentCode?: string;
      groupId?: string | null;
    };

    if (!id) {
      return NextResponse.json({ error: "Talaba ID shart." }, { status: 400 });
    }

    const student = await prisma.student.findUnique({
      where: { id },
      include: { user: true },
    });
    if (!student) {
      return NextResponse.json({ error: "Talaba topilmadi." }, { status: 404 });
    }

    await prisma.user.update({
      where: { id: student.userId },
      data: {
        ...(fullName ? { fullName: fullName.trim() } : {}),
        ...(phone !== undefined ? { phone: phone ? phone.trim() : null } : {}),
        ...(email !== undefined ? { email: email ? email.trim().toLowerCase() : null } : {}),
      },
    });

    if (studentCode) {
      await prisma.student.update({
        where: { id },
        data: { studentCode: studentCode.trim() },
      });
    }

    if (groupId !== undefined) {
      await syncStudentGroupMembership(id, groupId || null);
    }

    await writeAuditLog({
      actorId: user.id,
      action: "STUDENT_UPDATED",
      entityType: "STUDENT",
      entityId: id,
      details: `Talaba ma'lumotlari/guruhi yangilandi: ${fullName || student.user.fullName}`,
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Talabani yangilashda xato." }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireApiAuth(["ADMIN"]);
  if ("errorResponse" in auth) return auth.errorResponse;
  const { user } = auth;

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id shart." }, { status: 400 });

  const student = await prisma.student.findUnique({
    where: { id },
    include: { user: true },
  });
  if (!student) return NextResponse.json({ error: "Talaba topilmadi." }, { status: 404 });

  await prisma.user.delete({ where: { id: student.userId } });

  await writeAuditLog({
    actorId: user.id,
    action: "STUDENT_DELETED",
    entityType: "STUDENT",
    entityId: id,
    details: `Talaba o‘chirildi: ${student.user.fullName}`,
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ success: true });
}
