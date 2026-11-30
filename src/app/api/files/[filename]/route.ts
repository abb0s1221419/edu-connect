import fs from "fs/promises";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "../../../../lib/auth";
import { canUserAccessChat } from "../../../../lib/chat-sync";
import { prisma } from "../../../../lib/prisma";
import { UPLOAD_DIR } from "../../../../lib/upload";

const EXT_TO_MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

export async function GET(
  _req: NextRequest,
  { params }: { params: { filename: string } }
) {
  const auth = await requireApiAuth();
  if ("errorResponse" in auth) return auth.errorResponse;
  const { user } = auth;

  const safeName = path.basename(params.filename);
  if (safeName !== params.filename || !/^[a-zA-Z0-9._-]+$/.test(safeName)) {
    return NextResponse.json({ error: "Noto‘g‘ri fayl nomi" }, { status: 400 });
  }

  // Verify chat attachment authorization if file belongs to a message
  const attachment = await prisma.messageAttachment.findFirst({
    where: { fileUrl: `/api/files/${safeName}` },
    include: { message: { select: { chatRoomId: true, isDeleted: true } } },
  });

  if (attachment) {
    if (attachment.message.isDeleted && user.role !== "ADMIN") {
      return NextResponse.json({ error: "Fayl o‘chirilgan" }, { status: 404 });
    }
    const allowed = await canUserAccessChat(user, attachment.message.chatRoomId);
    if (!allowed) {
      return NextResponse.json({ error: "Ruxsat berilmadi" }, { status: 403 });
    }
  }

  const fullPath = path.join(UPLOAD_DIR, safeName);
  try {
    const fileBuf = await fs.readFile(fullPath);
    const ext = path.extname(safeName).toLowerCase();
    const contentType = EXT_TO_MIME[ext] || "application/octet-stream";

    return new NextResponse(fileBuf, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "private, max-age=3600",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json({ error: "Fayl topilmadi" }, { status: 404 });
  }
}
