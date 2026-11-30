import { NextRequest, NextResponse } from "next/server";
import {
  clearSessionCookie,
  getCurrentUser,
  SESSION_COOKIE_NAME,
  writeAuditLog,
  getClientIp,
} from "../../../../lib/auth";
import { prisma } from "../../../../lib/prisma";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  const rawToken = req.cookies.get(SESSION_COOKIE_NAME)?.value;

  if (user && rawToken) {
    await prisma.userSession.updateMany({
      where: { id: user.sessionId },
      data: { revokedAt: new Date() },
    });
    await writeAuditLog({
      actorId: user.id,
      action: "LOGOUT",
      entityType: "AUTH",
      entityId: user.id,
      ipAddress: getClientIp(req),
    });
  }

  const res = NextResponse.json({ success: true });
  clearSessionCookie(res);
  return res;
}
