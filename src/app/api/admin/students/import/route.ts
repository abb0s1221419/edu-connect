import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { hashPassword, requireApiAuth, writeAuditLog, getClientIp } from "../../../../../lib/auth";
import { syncStudentGroupMembership } from "../../../../../lib/chat-sync";
import { prisma } from "../../../../../lib/prisma";

interface ImportRow {
  fullName?: string;
  username?: string;
  password?: string;
  studentCode?: string;
  groupName?: string;
  email?: string;
  phone?: string;
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(["ADMIN"]);
  if ("errorResponse" in auth) return auth.errorResponse;
  const { user } = auth;

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const defaultGroupId = formData.get("defaultGroupId")
      ? String(formData.get("defaultGroupId"))
      : null;

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "Excel yoki CSV fayli tanlanmadi." }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const workbook = XLSX.read(buffer, { type: "buffer" });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      return NextResponse.json({ error: "Fayl ichida jadval topilmadi." }, { status: 400 });
    }

    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
      workbook.Sheets[firstSheetName]
    );

    if (rows.length === 0) {
      return NextResponse.json({ error: "Faylda talabalar ro‘yxati bo‘sh." }, { status: 400 });
    }
    if (rows.length > 500) {
      return NextResponse.json(
        { error: "Bir martada ko‘pi bilan 500 ta talaba import qilish mumkin." },
        { status: 400 }
      );
    }

    const groups = await prisma.group.findMany({ select: { id: true, name: true } });
    const groupByName = new Map(groups.map((g) => [g.name.toLowerCase(), g.id]));

    let importedCount = 0;
    const errors: string[] = [];

    for (let i = 0; i < rows.length; i++) {
      const raw = rows[i];
      const normalized: ImportRow = {
        fullName: String(
          raw.fullName || raw.FullName || raw["F.I.Sh"] || raw["Ism"] || ""
        ).trim(),
        username: String(
          raw.username || raw.Username || raw["Login"] || raw["login"] || ""
        )
          .trim()
          .toLowerCase(),
        password: String(
          raw.password || raw.Password || raw["Parol"] || raw["parol"] || "Student123!"
        ).trim(),
        studentCode: String(
          raw.studentCode || raw.StudentCode || raw["ID"] || raw["TalabaKodi"] || ""
        ).trim(),
        groupName: String(
          raw.groupName || raw.Group || raw["Guruh"] || ""
        ).trim(),
        email: String(raw.email || raw.Email || "").trim().toLowerCase(),
        phone: String(raw.phone || raw.Phone || raw["Telefon"] || "").trim(),
      };

      const rowNum = i + 2;
      if (!normalized.fullName || !normalized.username) {
        errors.push(`${rowNum}-qator: F.I.Sh va login kiritilishi shart.`);
        continue;
      }

      const existingUser = await prisma.user.findUnique({
        where: { username: normalized.username },
      });
      if (existingUser) {
        errors.push(`${rowNum}-qator: '${normalized.username}' logini band.`);
        continue;
      }

      const studentCode =
        normalized.studentCode || `STU-${Date.now().toString().slice(-5)}-${i + 1}`;
      const existingCode = await prisma.student.findUnique({ where: { studentCode } });
      if (existingCode) {
        errors.push(`${rowNum}-qator: '${studentCode}' talaba kodi band.`);
        continue;
      }

      const resolvedGroupId =
        (normalized.groupName && groupByName.get(normalized.groupName.toLowerCase())) ||
        defaultGroupId ||
        null;

      const passwordHash = await hashPassword(normalized.password || "Student123!");

      const created = await prisma.user.create({
        data: {
          username: normalized.username,
          email: normalized.email || null,
          passwordHash,
          fullName: normalized.fullName,
          phone: normalized.phone || null,
          role: "STUDENT",
          student: {
            create: {
              studentCode,
              enrollmentYear: new Date().getFullYear(),
            },
          },
        },
        include: { student: true },
      });

      if (resolvedGroupId && created.student) {
        await syncStudentGroupMembership(created.student.id, resolvedGroupId);
      }

      importedCount++;
    }

    await writeAuditLog({
      actorId: user.id,
      action: "STUDENTS_BULK_IMPORTED",
      entityType: "STUDENT",
      details: `${importedCount} ta talaba import qilindi, ${errors.length} ta xatolik`,
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({
      importedCount,
      failedCount: errors.length,
      errors: errors.slice(0, 20),
    });
  } catch (err) {
    console.error("Bulk import error:", err);
    return NextResponse.json({ error: "Faylni o‘qishda xatolik yuz berdi." }, { status: 400 });
  }
}
