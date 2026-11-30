import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "../../../lib/auth";
import { saveValidatedImage } from "../../../lib/upload";

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth();
  if ("errorResponse" in auth) return auth.errorResponse;

  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "Rasm fayli topilmadi." }, { status: 400 });
    }

    const saved = await saveValidatedImage(file);
    return NextResponse.json(saved, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Rasm yuklashda xato.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
