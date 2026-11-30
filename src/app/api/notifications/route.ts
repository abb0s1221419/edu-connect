import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "../../../lib/auth";
import { prisma } from "../../../lib/prisma";

export async function GET() {
  const auth = await requireApiAuth();
  if ("errorResponse" in auth) return auth.errorResponse;
  const { user } = auth;

  const [notifications, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 60,
    }),
    prisma.notification.count({
      where: { userId: user.id, isRead: false },
    }),
  ]);

  return NextResponse.json({ notifications, unreadCount });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireApiAuth();
  if ("errorResponse" in auth) return auth.errorResponse;
  const { user } = auth;

  const body = await req.json().catch(() => ({}));
  const id = typeof body.id === "string" ? body.id : null;

  if (id) {
    await prisma.notification.updateMany({
      where: { id, userId: user.id },
      data: { isRead: true, readAt: new Date() },
    });
  } else {
    await prisma.notification.updateMany({
      where: { userId: user.id, isRead: false },
      data: { isRead: true, readAt: new Date() },
    });
  }

  return NextResponse.json({ success: true });
}
