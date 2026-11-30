import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "../../../../lib/prisma";
import {
  checkLoginRateLimit,
  createUserSession,
  getClientIp,
  getDashboardPathForRole,
  recordLoginAttempt,
  setSessionCookie,
  verifyPassword,
  writeAuditLog,
} from "../../../../lib/auth";

const loginSchema = z.object({
  username: z.string().trim().min(2, "Login kiritilishi shart").max(80),
  password: z.string().min(1, "Parol kiritilishi shart").max(128),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Login va parolni kiriting." },
        { status: 400 }
      );
    }

    const username = parsed.data.username.trim();
    const password = parsed.data.password;
    const ipAddress = getClientIp(req);

    // Rate limiting check
    const rate = await checkLoginRateLimit(username, ipAddress);
    if (!rate.allowed) {
      await writeAuditLog({
        action: "LOGIN_RATE_LIMITED",
        entityType: "AUTH",
        details: `Login urinishlari chegaradan oshdi: ${username}`,
        ipAddress,
      });
      return NextResponse.json(
        {
          error: `Juda ko‘p noto‘g‘ri urinish. Iltimos, ${rate.retryAfterMinutes} daqiqadan keyin qayta urinib ko‘ring.`,
        },
        { status: 429 }
      );
    }

    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { username: username.toLowerCase() },
          { username: username },
          { email: username.toLowerCase() },
        ],
      },
    });

    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      await recordLoginAttempt(username, ipAddress, false);
      await writeAuditLog({
        action: "LOGIN_FAILED",
        entityType: "AUTH",
        details: `Noto‘g‘ri login/parol urinishi: ${username}`,
        ipAddress,
      });
      return NextResponse.json(
        { error: "Login yoki parol noto‘g‘ri." },
        { status: 401 }
      );
    }

    if (!user.isActive) {
      return NextResponse.json(
        { error: "Akkauntingiz faol emas. Administrator bilan bog‘laning." },
        { status: 403 }
      );
    }

    if (user.isBlocked) {
      if (user.blockedUntil && user.blockedUntil < new Date()) {
        await prisma.user.update({
          where: { id: user.id },
          data: { isBlocked: false, blockedUntil: null, blockReason: null },
        });
      } else {
        return NextResponse.json(
          {
            error: user.blockReason
              ? `Akkauntingiz vaqtincha bloklangan: ${user.blockReason}`
              : "Akkauntingiz vaqtincha bloklangan. Administrator bilan bog‘laning.",
          },
          { status: 403 }
        );
      }
    }

    await recordLoginAttempt(username, ipAddress, true);
    const { rawToken, expiresAt } = await createUserSession(user.id, req);

    await writeAuditLog({
      actorId: user.id,
      action: "LOGIN_SUCCESS",
      entityType: "AUTH",
      entityId: user.id,
      details: `${user.role} tizimga kirdi`,
      ipAddress,
    });

    const res = NextResponse.json({
      user: {
        id: user.id,
        username: user.username,
        fullName: user.fullName,
        role: user.role,
        avatarUrl: user.avatarUrl,
      },
      redirectTo: getDashboardPathForRole(user.role),
    });

    setSessionCookie(res, rawToken, expiresAt);
    return res;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Tizimga kirishda server xatoligi yuz berdi." },
      { status: 500 }
    );
  }
}
