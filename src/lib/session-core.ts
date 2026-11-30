import crypto from "crypto";
import { prisma } from "@/lib/prisma";

export const SESSION_COOKIE_NAME = "edu_connect_session";

export type UserRole = "ADMIN" | "TEACHER" | "STUDENT";

export interface AuthenticatedUser {
  id: string;
  username: string;
  email: string | null;
  fullName: string;
  phone: string | null;
  avatarUrl: string | null;
  role: UserRole;
  isActive: boolean;
  isBlocked: boolean;
  studentId: string | null;
  teacherId: string | null;
  teacherCanManageStudents: boolean;
  sessionId: string;
}

export function hashToken(rawToken: string): string {
  const secret = process.env.SESSION_SECRET || "edu-connect-fallback-secret";
  return crypto.createHmac("sha256", secret).update(rawToken).digest("hex");
}

export async function getSessionFromRawToken(
  rawToken?: string | null
): Promise<AuthenticatedUser | null> {
  if (!rawToken) return null;
  const tokenHash = hashToken(rawToken);

  const session = await prisma.userSession.findUnique({
    where: { tokenHash },
    include: {
      user: {
        include: {
          student: { select: { id: true } },
          teacher: { select: { id: true, canManageStudents: true } },
        },
      },
    },
  });

  if (!session || session.revokedAt || session.expiresAt < new Date()) {
    return null;
  }

  const user = session.user;
  if (!user || !user.isActive) return null;

  if (user.isBlocked) {
    if (user.blockedUntil && user.blockedUntil < new Date()) {
      await prisma.user.update({
        where: { id: user.id },
        data: { isBlocked: false, blockedUntil: null, blockReason: null },
      });
    } else {
      return null;
    }
  }

  return {
    id: user.id,
    username: user.username,
    email: user.email,
    fullName: user.fullName,
    phone: user.phone,
    avatarUrl: user.avatarUrl,
    role: user.role as UserRole,
    isActive: user.isActive,
    isBlocked: user.isBlocked,
    studentId: user.student?.id ?? null,
    teacherId: user.teacher?.id ?? null,
    teacherCanManageStudents: user.teacher?.canManageStudents ?? false,
    sessionId: session.id,
  };
}
