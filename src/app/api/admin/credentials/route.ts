import { NextRequest, NextResponse } from "next/server";
import {
  hashPassword,
  requireApiAuth,
  revokeAllUserSessions,
  writeAuditLog,
  getClientIp,
} from "../../../../lib/auth";
import { prisma } from "../../../../lib/prisma";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(["ADMIN"]);
  if ("errorResponse" in auth) return auth.errorResponse;

  const role = req.nextUrl.searchParams.get("role") || "";
  const search = req.nextUrl.searchParams.get("q")?.trim() || "";
  const page = Math.max(1, Number(req.nextUrl.searchParams.get("page")) || 1);
  const limit = Math.min(200, Math.max(10, Number(req.nextUrl.searchParams.get("limit")) || 50));

  const where = {
    ...(role ? { role } : {}),
    ...(search
      ? {
          OR: [
            { fullName: { contains: search } },
            { username: { contains: search } },
            { email: { contains: search } },
          ],
        }
      : {}),
  };

  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: [{ role: "asc" }, { createdAt: "desc" }],
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true,
        username: true,
        email: true,
        fullName: true,
        role: true,
        isActive: true,
        isBlocked: true,
        blockedUntil: true,
        blockReason: true,
        lastLoginAt: true,
        lastActiveAt: true,
        createdAt: true,
      },
    }),
  ]);

  return NextResponse.json({
    users,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireApiAuth(["ADMIN"]);
  if ("errorResponse" in auth) return auth.errorResponse;
  const { user: adminUser } = auth;

  try {
    const body = await req.json();
    const { userId, action, newPassword, blockHours, blockReason, username } = body as {
      userId: string;
      action: "RESET_PASSWORD" | "BLOCK" | "UNBLOCK" | "UPDATE_USERNAME" | "TOGGLE_ACTIVE";
      newPassword?: string;
      blockHours?: number;
      blockReason?: string;
      username?: string;
    };

    if (!userId || !action) {
      return NextResponse.json({ error: "userId va action shart." }, { status: 400 });
    }

    const target = await prisma.user.findUnique({ where: { id: userId } });
    if (!target) {
      return NextResponse.json({ error: "Foydalanuvchi topilmadi." }, { status: 404 });
    }

    if (action === "RESET_PASSWORD") {
      if (!newPassword || newPassword.length < 6) {
        return NextResponse.json(
          { error: "Yangi parol kamida 6 belgidan iborat bo‘lishi kerak." },
          { status: 400 }
        );
      }
      const passwordHash = await hashPassword(newPassword);
      await prisma.user.update({ where: { id: userId }, data: { passwordHash } });
      await revokeAllUserSessions(userId);
      await writeAuditLog({
        actorId: adminUser.id,
        action: "PASSWORD_RESET",
        entityType: "USER",
        entityId: userId,
        details: `${target.username} paroli tiklandi`,
        ipAddress: getClientIp(req),
      });
    } else if (action === "BLOCK") {
      if (target.id === adminUser.id) {
        return NextResponse.json({ error: "O‘zingizni bloklay olmaysiz." }, { status: 400 });
      }
      const blockedUntil =
        blockHours && blockHours > 0
          ? new Date(Date.now() + blockHours * 3600 * 1000)
          : null;
      await prisma.user.update({
        where: { id: userId },
        data: {
          isBlocked: true,
          blockedUntil,
          blockReason: blockReason || "Administrator tomonidan vaqtincha bloklandi",
        },
      });
      await revokeAllUserSessions(userId);
      await writeAuditLog({
        actorId: adminUser.id,
        action: "USER_BLOCKED",
        entityType: "USER",
        entityId: userId,
        details: `${target.username} bloklandi (${blockReason || "sababsiz"})`,
        ipAddress: getClientIp(req),
      });
    } else if (action === "UNBLOCK") {
      await prisma.user.update({
        where: { id: userId },
        data: { isBlocked: false, blockedUntil: null, blockReason: null },
      });
      await writeAuditLog({
        actorId: adminUser.id,
        action: "USER_UNBLOCKED",
        entityType: "USER",
        entityId: userId,
        details: `${target.username} blokdan chiqarildi`,
        ipAddress: getClientIp(req),
      });
    } else if (action === "UPDATE_USERNAME") {
      const clean = (username || "").trim().toLowerCase();
      if (clean.length < 3) {
        return NextResponse.json({ error: "Login kamida 3 belgi bo‘lishi kerak." }, { status: 400 });
      }
      await prisma.user.update({ where: { id: userId }, data: { username: clean } });
      await writeAuditLog({
        actorId: adminUser.id,
        action: "USERNAME_UPDATED",
        entityType: "USER",
        entityId: userId,
        details: `Login o‘zgartirildi: ${target.username} -> ${clean}`,
        ipAddress: getClientIp(req),
      });
    } else if (action === "TOGGLE_ACTIVE") {
      if (target.id === adminUser.id) {
        return NextResponse.json({ error: "O‘zingizni o‘chira olmaysiz." }, { status: 400 });
      }
      await prisma.user.update({
        where: { id: userId },
        data: { isActive: !target.isActive },
      });
      if (target.isActive) await revokeAllUserSessions(userId);
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Amalni bajarishda xatolik." }, { status: 400 });
  }
}
