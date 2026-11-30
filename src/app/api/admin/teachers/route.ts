import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { hashPassword, requireApiAuth, writeAuditLog, getClientIp } from "../../../../lib/auth";
import { prisma } from "../../../../lib/prisma";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(["ADMIN"]);
  if ("errorResponse" in auth) return auth.errorResponse;

  const search = req.nextUrl.searchParams.get("q")?.trim() || "";
  const all = req.nextUrl.searchParams.get("all") === "true";

  if (all) {
    const teachers = await prisma.teacher.findMany({
      orderBy: { user: { fullName: "asc" } },
      select: {
        id: true,
        specialization: true,
        user: { select: { fullName: true } },
      },
    });
    return NextResponse.json({ teachers, total: teachers.length });
  }

  const page = Math.max(1, Number(req.nextUrl.searchParams.get("page")) || 1);
  const limit = Math.min(200, Math.max(10, Number(req.nextUrl.searchParams.get("limit")) || 50));

  const where = search
    ? {
        OR: [
          { employeeCode: { contains: search } },
          { specialization: { contains: search } },
          { user: { fullName: { contains: search } } },
          { user: { username: { contains: search } } },
        ],
      }
    : undefined;

  const [total, teachers] = await Promise.all([
    prisma.teacher.count({ where }),
    prisma.teacher.findMany({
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
        assignments: {
          include: {
            group: { select: { id: true, name: true } },
            subject: { select: { id: true, name: true } },
          },
        },
        _count: { select: { chatRooms: true, assignments: true } },
      },
    }),
  ]);

  return NextResponse.json({
    teachers,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  });
}

const createTeacherSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  username: z.string().trim().min(3).max(60),
  password: z.string().min(6).max(128),
  employeeCode: z.string().trim().min(2).max(40),
  title: z.string().trim().max(80).optional(),
  specialization: z.string().trim().max(120).optional(),
  canManageStudents: z.boolean().optional(),
  email: z.string().trim().email().optional().or(z.literal("")),
  phone: z.string().trim().max(30).optional(),
});

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(["ADMIN"]);
  if ("errorResponse" in auth) return auth.errorResponse;
  const { user } = auth;

  try {
    const body = await req.json();
    const parsed = createTeacherSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Ma'lumotlar noto‘g‘ri" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const username = d.username.toLowerCase();

    if (await prisma.user.findUnique({ where: { username } })) {
      return NextResponse.json({ error: "Bu login band." }, { status: 409 });
    }
    if (await prisma.teacher.findUnique({ where: { employeeCode: d.employeeCode } })) {
      return NextResponse.json({ error: "Bu xodim kodi band." }, { status: 409 });
    }

    const passwordHash = await hashPassword(d.password);
    const created = await prisma.user.create({
      data: {
        username,
        email: d.email ? d.email.toLowerCase() : null,
        passwordHash,
        fullName: d.fullName,
        phone: d.phone || null,
        role: "TEACHER",
        teacher: {
          create: {
            employeeCode: d.employeeCode,
            title: d.title || "O‘qituvchi",
            specialization: d.specialization || null,
            canManageStudents: Boolean(d.canManageStudents),
          },
        },
      },
      include: { teacher: true },
    });

    await writeAuditLog({
      actorId: user.id,
      action: "TEACHER_CREATED",
      entityType: "TEACHER",
      entityId: created.teacher?.id ?? created.id,
      details: `O‘qituvchi yaratildi: ${d.fullName}`,
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ teacher: created.teacher, user: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "O‘qituvchi yaratishda xato." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireApiAuth(["ADMIN"]);
  if ("errorResponse" in auth) return auth.errorResponse;
  const { user } = auth;

  try {
    const body = await req.json();
    const { id, fullName, phone, email, employeeCode, title, specialization, canManageStudents } =
      body as {
        id: string;
        fullName?: string;
        phone?: string | null;
        email?: string | null;
        employeeCode?: string;
        title?: string;
        specialization?: string;
        canManageStudents?: boolean;
      };

    const teacher = await prisma.teacher.findUnique({
      where: { id },
      include: { user: true },
    });
    if (!teacher) {
      return NextResponse.json({ error: "O‘qituvchi topilmadi." }, { status: 404 });
    }

    await prisma.user.update({
      where: { id: teacher.userId },
      data: {
        ...(fullName ? { fullName: fullName.trim() } : {}),
        ...(phone !== undefined ? { phone: phone ? phone.trim() : null } : {}),
        ...(email !== undefined ? { email: email ? email.trim().toLowerCase() : null } : {}),
      },
    });

    await prisma.teacher.update({
      where: { id },
      data: {
        ...(employeeCode ? { employeeCode: employeeCode.trim() } : {}),
        ...(title !== undefined ? { title: title || null } : {}),
        ...(specialization !== undefined ? { specialization: specialization || null } : {}),
        ...(canManageStudents !== undefined ? { canManageStudents } : {}),
      },
    });

    await writeAuditLog({
      actorId: user.id,
      action: "TEACHER_UPDATED",
      entityType: "TEACHER",
      entityId: id,
      details: `O‘qituvchi yangilandi: ${fullName || teacher.user.fullName}`,
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Yangilashda xato." }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireApiAuth(["ADMIN"]);
  if ("errorResponse" in auth) return auth.errorResponse;
  const { user } = auth;

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id shart." }, { status: 400 });

  const teacher = await prisma.teacher.findUnique({
    where: { id },
    include: { user: true },
  });
  if (!teacher) return NextResponse.json({ error: "O‘qituvchi topilmadi." }, { status: 404 });

  await prisma.user.delete({ where: { id: teacher.userId } });

  await writeAuditLog({
    actorId: user.id,
    action: "TEACHER_DELETED",
    entityType: "TEACHER",
    entityId: id,
    details: `O‘qituvchi o‘chirildi: ${teacher.user.fullName}`,
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ success: true });
}
