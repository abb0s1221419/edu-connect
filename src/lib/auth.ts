import crypto from "crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  SESSION_COOKIE_NAME,
  hashToken,
  getSessionFromRawToken,
  type UserRole,
  type AuthenticatedUser,
} from "@/lib/session-core";

export {
  SESSION_COOKIE_NAME,
  hashToken,
  getSessionFromRawToken,
  type UserRole,
  type AuthenticatedUser,
};

const SESSION_TTL_DAYS = 7;
const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_WINDOW_MINUTES = 15;

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function getClientIp(req?: Request | NextRequest): string {
  if (!req) return "127.0.0.1";
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "127.0.0.1";
}

export async function checkLoginRateLimit(username: string, ipAddress: string): Promise<{
  allowed: boolean;
  remainingAttempts: number;
  retryAfterMinutes?: number;
}> {
  const windowStart = new Date(Date.now() - LOCKOUT_WINDOW_MINUTES * 60 * 1000);
  const recentFailures = await prisma.loginAttempt.count({
    where: {
      success: false,
      createdAt: { gte: windowStart },
      OR: [{ username: username.toLowerCase() }, { ipAddress }],
    },
  });

  if (recentFailures >= MAX_LOGIN_ATTEMPTS) {
    return {
      allowed: false,
      remainingAttempts: 0,
      retryAfterMinutes: LOCKOUT_WINDOW_MINUTES,
    };
  }

  return {
    allowed: true,
    remainingAttempts: MAX_LOGIN_ATTEMPTS - recentFailures,
  };
}

export async function recordLoginAttempt(username: string, ipAddress: string, success: boolean) {
  await prisma.loginAttempt.create({
    data: {
      username: username.toLowerCase(),
      ipAddress,
      success,
    },
  });
}

export async function createUserSession(
  userId: string,
  req?: Request | NextRequest
): Promise<{ rawToken: string; expiresAt: Date }> {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);

  await prisma.userSession.create({
    data: {
      tokenHash,
      userId,
      userAgent: req?.headers.get("user-agent")?.slice(0, 250) ?? null,
      ipAddress: getClientIp(req),
      expiresAt,
    },
  });

  await prisma.user.update({
    where: { id: userId },
    data: { lastLoginAt: new Date(), lastActiveAt: new Date() },
  });

  return { rawToken, expiresAt };
}

export function setSessionCookie(res: NextResponse, rawToken: string, expiresAt: Date) {
  res.cookies.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && process.env.APP_URL?.startsWith("https://"),
    path: "/",
    expires: expiresAt,
  });
}

export function clearSessionCookie(res: NextResponse) {
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const cookieStore = cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return getSessionFromRawToken(rawToken);
}

export async function requireApiAuth(
  allowedRoles?: UserRole[]
): Promise<{ user: AuthenticatedUser } | { errorResponse: NextResponse }> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      errorResponse: NextResponse.json(
        { error: "Avtorizatsiya talab qilinadi. Iltimos, tizimga kiring." },
        { status: 401 }
      ),
    };
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return {
      errorResponse: NextResponse.json(
        { error: "Sizda ushbu amalni bajarish uchun ruxsat yo‘q." },
        { status: 403 }
      ),
    };
  }

  return { user };
}

export async function revokeAllUserSessions(userId: string) {
  await prisma.userSession.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function writeAuditLog(params: {
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: string | null;
  ipAddress?: string | null;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: params.actorId ?? null,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId ?? null,
        details: params.details ?? null,
        ipAddress: params.ipAddress ?? null,
      },
    });
  } catch (err) {
    console.error("Audit log yozishda xato:", err);
  }
}

export function getDashboardPathForRole(role: string): string {
  switch (role) {
    case "ADMIN":
      return "/admin";
    case "TEACHER":
      return "/teacher";
    case "STUDENT":
    default:
      return "/student";
  }
}
