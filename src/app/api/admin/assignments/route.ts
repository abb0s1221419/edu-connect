import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth, writeAuditLog, getClientIp } from "../../../../lib/auth";
import { syncChatRoomForAssignment } from "../../../../lib/chat-sync";
import { prisma } from "../../../../lib/prisma";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(["ADMIN"]);
  if ("errorResponse" in auth) return auth.errorResponse;

  const page = Math.max(1, Number(req.nextUrl.searchParams.get("page")) || 1);
  const limit = Math.min(200, Math.max(10, Number(req.nextUrl.searchParams.get("limit")) || 50));

  const [total, assignments] = await Promise.all([
    prisma.teacherAssignment.count(),
    prisma.teacherAssignment.findMany({
      orderBy: { assignedAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        teacher: { include: { user: { select: { id: true, fullName: true, username: true } } } },
        subject: true,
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
            _count: { select: { studentAssignments: { where: { isActive: true } } } },
          },
        },
        chatRoom: {
          select: {
            id: true,
            name: true,
            _count: { select: { members: true, messages: true } },
          },
        },
      },
    }),
  ]);

  return NextResponse.json({
    assignments,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  });
}

const assignmentSchema = z.object({
  teacherId: z.string().min(1, "O‘qituvchi tanlanishi shart"),
  groupId: z.string().min(1, "Guruh tanlanishi shart"),
  subjectId: z.string().min(1, "Fan tanlanishi shart"),
});

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(["ADMIN"]);
  if ("errorResponse" in auth) return auth.errorResponse;
  const { user } = auth;

  try {
    const body = await req.json();
    const parsed = assignmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Ma'lumotlar noto‘g‘ri" },
        { status: 400 }
      );
    }

    const { teacherId, groupId, subjectId } = parsed.data;

    // Upsert assignment (if group+subject already exists, reassign teacher and auto-update chat!)
    const assignment = await prisma.teacherAssignment.upsert({
      where: {
        groupId_subjectId: { groupId, subjectId },
      },
      create: {
        teacherId,
        groupId,
        subjectId,
      },
      update: {
        teacherId,
      },
    });

    // Automatically create or update dedicated ChatRoom + sync teacher & group students!
    const chatRoom = await syncChatRoomForAssignment(assignment.id);

    await writeAuditLog({
      actorId: user.id,
      action: "TEACHER_ASSIGNED_AUTO_CHAT",
      entityType: "CHAT_ROOM",
      entityId: chatRoom?.id ?? assignment.id,
      details: `O‘qituvchi guruh va fanga biriktirildi, chat xonasi sinxronlandi: ${chatRoom?.name}`,
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ assignment, chatRoom }, { status: 201 });
  } catch (err) {
    console.error("Assignment error:", err);
    return NextResponse.json(
      { error: "Biriktirish va avtomatik chat yaratishda xato yuz berdi." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireApiAuth(["ADMIN"]);
  if ("errorResponse" in auth) return auth.errorResponse;
  const { user } = auth;

  try {
    const body = await req.json();
    const { id, teacherId } = body as { id: string; teacherId: string };
    if (!id || !teacherId) {
      return NextResponse.json({ error: "id va teacherId talab qilinadi" }, { status: 400 });
    }

    const assignment = await prisma.teacherAssignment.update({
      where: { id },
      data: { teacherId },
    });

    const chatRoom = await syncChatRoomForAssignment(assignment.id);

    await writeAuditLog({
      actorId: user.id,
      action: "TEACHER_REASSIGNED",
      entityType: "CHAT_ROOM",
      entityId: chatRoom?.id ?? id,
      details: `Chat o‘qituvchisi yangilandi: ${chatRoom?.name}`,
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ assignment, chatRoom });
  } catch {
    return NextResponse.json({ error: "O‘qituvchini yangilashda xato." }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireApiAuth(["ADMIN"]);
  if ("errorResponse" in auth) return auth.errorResponse;
  const { user } = auth;

  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "id parametri shart." }, { status: 400 });
  }

  try {
    const existing = await prisma.teacherAssignment.findUnique({
      where: { id },
      include: { chatRoom: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "Biriktirish topilmadi." }, { status: 404 });
    }

    if (existing.chatRoom) {
      await prisma.chatRoom.update({
        where: { id: existing.chatRoom.id },
        data: { isArchived: true, teacherAssignmentId: null },
      });
    }

    await prisma.teacherAssignment.delete({ where: { id } });

    await writeAuditLog({
      actorId: user.id,
      action: "TEACHER_ASSIGNMENT_DELETED",
      entityType: "TEACHER_ASSIGNMENT",
      entityId: id,
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "O‘chirishda xato yuz berdi." }, { status: 400 });
  }
}
