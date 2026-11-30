import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "../../../../../../lib/auth";
import { canUserAccessChat, canUserManageChat } from "../../../../../../lib/chat-sync";
import { prisma } from "../../../../../../lib/prisma";
import { emitToRoom } from "../../../../../../lib/realtime";

const editSchema = z.object({
  content: z.string().trim().min(1, "Xabar matni bo‘sh bo‘lmasligi kerak").max(4000),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: { roomId: string; messageId: string } }
) {
  const auth = await requireApiAuth();
  if ("errorResponse" in auth) return auth.errorResponse;
  const { user } = auth;

  const allowed = await canUserAccessChat(user, params.roomId);
  if (!allowed) {
    return NextResponse.json({ error: "Ruxsat yo‘q." }, { status: 403 });
  }

  const msg = await prisma.message.findFirst({
    where: { id: params.messageId, chatRoomId: params.roomId },
  });
  if (!msg || msg.isDeleted) {
    return NextResponse.json({ error: "Xabar topilmadi." }, { status: 404 });
  }

  const canManage = await canUserManageChat(user, params.roomId);
  if (msg.senderId !== user.id && !canManage) {
    return NextResponse.json(
      { error: "Faqat o‘z xabaringizni yoki o‘qituvchi/admin xabarlarni tahrirlashi mumkin." },
      { status: 403 }
    );
  }

  const body = await req.json();
  const parsed = editSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Noto‘g‘ri matn" },
      { status: 400 }
    );
  }

  const updated = await prisma.message.update({
    where: { id: msg.id },
    data: {
      content: parsed.data.content,
      isEdited: true,
      editedAt: new Date(),
    },
    include: {
      sender: {
        select: { id: true, fullName: true, username: true, avatarUrl: true, role: true },
      },
      attachments: true,
    },
  });

  emitToRoom(params.roomId, "message:updated", updated);
  return NextResponse.json({ message: updated });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { roomId: string; messageId: string } }
) {
  const auth = await requireApiAuth();
  if ("errorResponse" in auth) return auth.errorResponse;
  const { user } = auth;

  const allowed = await canUserAccessChat(user, params.roomId);
  if (!allowed) {
    return NextResponse.json({ error: "Ruxsat yo‘q." }, { status: 403 });
  }

  const msg = await prisma.message.findFirst({
    where: { id: params.messageId, chatRoomId: params.roomId },
  });
  if (!msg) {
    return NextResponse.json({ error: "Xabar topilmadi." }, { status: 404 });
  }

  const canManage = await canUserManageChat(user, params.roomId);
  if (msg.senderId !== user.id && !canManage) {
    return NextResponse.json(
      { error: "Faqat o‘z xabaringizni yoki o‘qituvchi/admin xabarni o‘chira oladi." },
      { status: 403 }
    );
  }

  await prisma.message.update({
    where: { id: msg.id },
    data: {
      isDeleted: true,
      deletedAt: new Date(),
      content: null,
    },
  });

  emitToRoom(params.roomId, "message:deleted", {
    id: msg.id,
    chatRoomId: params.roomId,
  });

  return NextResponse.json({ success: true });
}
