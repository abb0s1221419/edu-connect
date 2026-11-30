import fs from "fs/promises";
import path from "path";
import crypto from "crypto";

export const UPLOAD_DIR = path.join(process.cwd(), "uploads");
const MAX_SIZE_BYTES = (Number(process.env.UPLOAD_MAX_SIZE_MB) || 5) * 1024 * 1024;

const ALLOWED_MIME: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

function detectImageTypeByMagicBytes(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return "image/jpeg";
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return "image/png";
  }
  // GIF: GIF87a or GIF89a
  const header6 = buf.subarray(0, 6).toString("ascii");
  if (header6 === "GIF87a" || header6 === "GIF89a") {
    return "image/gif";
  }
  // WEBP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}

export async function saveValidatedImage(file: File): Promise<{
  storedFileName: string;
  originalName: string;
  mimeType: string;
  fileSize: number;
  fileUrl: string;
}> {
  if (file.size === 0) {
    throw new Error("Bo‘sh fayl yuklash mumkin emas.");
  }
  if (file.size > MAX_SIZE_BYTES) {
    throw new Error(
      `Rasm hajmi ${Math.round(MAX_SIZE_BYTES / (1024 * 1024))} MB dan oshmasligi kerak.`
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const detectedMime = detectImageTypeByMagicBytes(buffer);
  if (!detectedMime || !ALLOWED_MIME[detectedMime]) {
    throw new Error("Faqat haqiqiy JPG, PNG, WEBP yoki GIF rasmlariga ruxsat beriladi.");
  }

  if (file.type && file.type !== detectedMime && !(file.type === "image/jpg" && detectedMime === "image/jpeg")) {
    throw new Error("Fayl turi uning ichki tarkibiga mos kelmadi.");
  }

  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const ext = ALLOWED_MIME[detectedMime];
  const storedFileName = `${crypto.randomUUID()}${ext}`;
  const fullPath = path.join(UPLOAD_DIR, storedFileName);

  await fs.writeFile(fullPath, buffer);

  return {
    storedFileName,
    originalName: file.name.replace(/[^\w.\-\s()]/g, "_").slice(0, 120) || `image${ext}`,
    mimeType: detectedMime,
    fileSize: buffer.length,
    fileUrl: `/api/files/${storedFileName}`,
  };
}
