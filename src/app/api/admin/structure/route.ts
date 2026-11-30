import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth, writeAuditLog, getClientIp } from "../../../../lib/auth";
import { prisma } from "../../../../lib/prisma";

export async function GET() {
  const auth = await requireApiAuth(["ADMIN"]);
  if ("errorResponse" in auth) return auth.errorResponse;

  const [institutions, faculties, departments, courses, groups, subjects] = await Promise.all([
    prisma.institution.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { faculties: true, subjects: true } } },
    }),
    prisma.faculty.findMany({
      orderBy: { name: "asc" },
      include: {
        institution: { select: { id: true, name: true, type: true } },
        _count: { select: { departments: true } },
      },
    }),
    prisma.department.findMany({
      orderBy: { name: "asc" },
      include: {
        faculty: {
          select: {
            id: true,
            name: true,
            institution: { select: { id: true, name: true } },
          },
        },
        _count: { select: { courses: true } },
      },
    }),
    prisma.course.findMany({
      orderBy: [{ level: "asc" }, { name: "asc" }],
      include: {
        department: {
          select: {
            id: true,
            name: true,
            faculty: {
              select: {
                id: true,
                name: true,
                institution: { select: { id: true, name: true } },
              },
            },
          },
        },
        _count: { select: { groups: true } },
      },
    }),
    prisma.group.findMany({
      orderBy: { name: "asc" },
      include: {
        course: {
          select: {
            id: true,
            name: true,
            level: true,
            department: {
              select: {
                id: true,
                name: true,
                faculty: {
                  select: {
                    id: true,
                    name: true,
                    institution: { select: { id: true, name: true } },
                  },
                },
              },
            },
          },
        },
        _count: {
          select: {
            studentAssignments: { where: { isActive: true } },
            chatRooms: true,
          },
        },
      },
    }),
    prisma.subject.findMany({
      orderBy: { name: "asc" },
      include: {
        institution: { select: { id: true, name: true } },
        _count: { select: { teacherAssignments: true, chatRooms: true } },
      },
    }),
  ]);

  return NextResponse.json({
    institutions,
    faculties,
    departments,
    courses,
    groups,
    subjects,
  });
}

const createSchema = z.object({
  entity: z.enum(["institution", "faculty", "department", "course", "group", "subject"]),
  data: z.record(z.any()),
});

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(["ADMIN"]);
  if ("errorResponse" in auth) return auth.errorResponse;
  const { user } = auth;

  try {
    const body = await req.json();
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Noto‘g‘ri so‘rov formati." }, { status: 400 });
    }

    const { entity, data } = parsed.data;
    let created: unknown;

    if (entity === "institution") {
      const name = String(data.name || "").trim();
      if (!name) return NextResponse.json({ error: "Nom kiritilishi shart." }, { status: 400 });
      created = await prisma.institution.create({
        data: {
          name,
          type: String(data.type || "UNIVERSITY"),
          shortName: data.shortName ? String(data.shortName).trim() : null,
          address: data.address ? String(data.address).trim() : null,
          description: data.description ? String(data.description).trim() : null,
        },
      });
    } else if (entity === "faculty") {
      const name = String(data.name || "").trim();
      const institutionId = String(data.institutionId || "").trim();
      if (!name || !institutionId) {
        return NextResponse.json({ error: "Nom va ta'lim muassasasi tanlanishi shart." }, { status: 400 });
      }
      created = await prisma.faculty.create({
        data: {
          name,
          institutionId,
          code: data.code ? String(data.code).trim() : null,
          description: data.description ? String(data.description).trim() : null,
        },
      });
    } else if (entity === "department") {
      const name = String(data.name || "").trim();
      const facultyId = String(data.facultyId || "").trim();
      if (!name || !facultyId) {
        return NextResponse.json({ error: "Nom va fakultet tanlanishi shart." }, { status: 400 });
      }
      created = await prisma.department.create({
        data: {
          name,
          facultyId,
          code: data.code ? String(data.code).trim() : null,
          description: data.description ? String(data.description).trim() : null,
        },
      });
    } else if (entity === "course") {
      const name = String(data.name || "").trim();
      const departmentId = String(data.departmentId || "").trim();
      if (!name || !departmentId) {
        return NextResponse.json({ error: "Kurs nomi va yo‘nalish tanlanishi shart." }, { status: 400 });
      }
      created = await prisma.course.create({
        data: {
          name,
          departmentId,
          level: Number(data.level) || 1,
        },
      });
    } else if (entity === "group") {
      const name = String(data.name || "").trim();
      const courseId = String(data.courseId || "").trim();
      if (!name || !courseId) {
        return NextResponse.json({ error: "Guruh nomi va kurs tanlanishi shart." }, { status: 400 });
      }
      created = await prisma.group.create({
        data: {
          name,
          courseId,
          academicYear: data.academicYear ? String(data.academicYear).trim() : "2026-2027",
        },
      });
    } else if (entity === "subject") {
      const name = String(data.name || "").trim();
      if (!name) return NextResponse.json({ error: "Fan nomi kiritilishi shart." }, { status: 400 });
      created = await prisma.subject.create({
        data: {
          name,
          code: data.code ? String(data.code).trim() : null,
          description: data.description ? String(data.description).trim() : null,
          institutionId: data.institutionId ? String(data.institutionId) : null,
        },
      });
    }

    await writeAuditLog({
      actorId: user.id,
      action: `${entity.toUpperCase()}_CREATED`,
      entityType: entity.toUpperCase(),
      details: `${entity} yaratildi: ${String(data.name || "")}`,
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error && err.message.includes("Unique constraint")
      ? "Bunday nomli yozuv allaqachon mavjud."
      : "Yaratishda xatolik yuz berdi.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireApiAuth(["ADMIN"]);
  if ("errorResponse" in auth) return auth.errorResponse;

  try {
    const body = await req.json();
    const { entity, id, data } = body as {
      entity: string;
      id: string;
      data: Record<string, unknown>;
    };
    if (!entity || !id) {
      return NextResponse.json({ error: "ID va obyekt turi ko‘rsatilishi shart." }, { status: 400 });
    }

    let updated: unknown;
    if (entity === "institution") {
      updated = await prisma.institution.update({
        where: { id },
        data: {
          ...(data.name ? { name: String(data.name).trim() } : {}),
          ...(data.type ? { type: String(data.type) } : {}),
          ...(data.shortName !== undefined ? { shortName: data.shortName ? String(data.shortName) : null } : {}),
          ...(data.address !== undefined ? { address: data.address ? String(data.address) : null } : {}),
        },
      });
    } else if (entity === "faculty") {
      updated = await prisma.faculty.update({
        where: { id },
        data: {
          ...(data.name ? { name: String(data.name).trim() } : {}),
          ...(data.code !== undefined ? { code: data.code ? String(data.code) : null } : {}),
          ...(data.institutionId ? { institutionId: String(data.institutionId) } : {}),
        },
      });
    } else if (entity === "department") {
      updated = await prisma.department.update({
        where: { id },
        data: {
          ...(data.name ? { name: String(data.name).trim() } : {}),
          ...(data.code !== undefined ? { code: data.code ? String(data.code) : null } : {}),
          ...(data.facultyId ? { facultyId: String(data.facultyId) } : {}),
        },
      });
    } else if (entity === "course") {
      updated = await prisma.course.update({
        where: { id },
        data: {
          ...(data.name ? { name: String(data.name).trim() } : {}),
          ...(data.level !== undefined ? { level: Number(data.level) || 1 } : {}),
          ...(data.departmentId ? { departmentId: String(data.departmentId) } : {}),
        },
      });
    } else if (entity === "group") {
      updated = await prisma.group.update({
        where: { id },
        data: {
          ...(data.name ? { name: String(data.name).trim() } : {}),
          ...(data.academicYear !== undefined ? { academicYear: data.academicYear ? String(data.academicYear) : null } : {}),
          ...(data.courseId ? { courseId: String(data.courseId) } : {}),
        },
      });
    } else if (entity === "subject") {
      updated = await prisma.subject.update({
        where: { id },
        data: {
          ...(data.name ? { name: String(data.name).trim() } : {}),
          ...(data.code !== undefined ? { code: data.code ? String(data.code) : null } : {}),
          ...(data.description !== undefined ? { description: data.description ? String(data.description) : null } : {}),
        },
      });
    } else {
      return NextResponse.json({ error: "Noma'lum obyekt turi." }, { status: 400 });
    }

    return NextResponse.json({ item: updated });
  } catch {
    return NextResponse.json({ error: "Yangilashda xato yuz berdi." }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireApiAuth(["ADMIN"]);
  if ("errorResponse" in auth) return auth.errorResponse;
  const { user } = auth;

  const entity = req.nextUrl.searchParams.get("entity");
  const id = req.nextUrl.searchParams.get("id");
  if (!entity || !id) {
    return NextResponse.json({ error: "entity va id parametrlari shart." }, { status: 400 });
  }

  try {
    if (entity === "institution") await prisma.institution.delete({ where: { id } });
    else if (entity === "faculty") await prisma.faculty.delete({ where: { id } });
    else if (entity === "department") await prisma.department.delete({ where: { id } });
    else if (entity === "course") await prisma.course.delete({ where: { id } });
    else if (entity === "group") await prisma.group.delete({ where: { id } });
    else if (entity === "subject") await prisma.subject.delete({ where: { id } });
    else return NextResponse.json({ error: "Noma'lum obyekt turi." }, { status: 400 });

    await writeAuditLog({
      actorId: user.id,
      action: `${entity.toUpperCase()}_DELETED`,
      entityType: entity.toUpperCase(),
      entityId: id,
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "O‘chirishda xato yuz berdi." }, { status: 400 });
  }
}
