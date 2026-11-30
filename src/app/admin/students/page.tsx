"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Download,
  Edit3,
  FileSpreadsheet,
  Plus,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import {
  Avatar,
  Badge,
  Button,
  Card,
  Input,
  Modal,
  Select,
} from "../../../components/ui/Primitives";

interface GroupItem {
  id: string;
  name: string;
  course: {
    name: string;
    department: {
      name: string;
      faculty: { name: string; institution: { name: string } };
    };
  };
}

interface StudentItem {
  id: string;
  studentCode: string;
  user: {
    id: string;
    username: string;
    email: string | null;
    fullName: string;
    phone: string | null;
    avatarUrl: string | null;
    isBlocked: boolean;
  };
  groupAssignments: {
    group: { id: string; name: string };
  }[];
}

export default function AdminStudentsPage() {
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [totalStudents, setTotalStudents] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [groups, setGroups] = useState<GroupItem[]>([]);
  const [search, setSearch] = useState("");
  const [groupFilter, setGroupFilter] = useState("");
  const [loading, setLoading] = useState(true);

  // Add/Edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<StudentItem | null>(null);
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [studentCode, setStudentCode] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [groupId, setGroupId] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Bulk Import modal
  const [importOpen, setImportOpen] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importGroupId, setImportGroupId] = useState("");
  const [importResult, setImportResult] = useState<{
    importedCount: number;
    failedCount: number;
    errors: string[];
  } | null>(null);
  const [importing, setImporting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search.trim()) params.set("q", search.trim());
    if (groupFilter) params.set("groupId", groupFilter);
    params.set("page", String(page));
    params.set("limit", "50");

    const [stRes, strRes] = await Promise.all([
      fetch(`/api/admin/students?${params.toString()}`, { cache: "no-store" }),
      fetch("/api/admin/structure", { cache: "no-store" }),
    ]);

    if (stRes.ok) {
      const sd = await stRes.json();
      setStudents(sd.students || []);
      setTotalStudents(sd.total ?? (sd.students || []).length);
      setTotalPages(sd.totalPages ?? 1);
    }
    if (strRes.ok) setGroups((await strRes.json()).groups || []);
    setLoading(false);
  }, [search, groupFilter, page]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setFullName("");
    setUsername("");
    setPassword("");
    setStudentCode(`STU-${Date.now().toString().slice(-5)}`);
    setPhone("");
    setEmail("");
    setGroupId(groups[0]?.id || "");
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (s: StudentItem) => {
    setEditing(s);
    setFullName(s.user.fullName);
    setUsername(s.user.username);
    setPassword("");
    setStudentCode(s.studentCode);
    setPhone(s.user.phone || "");
    setEmail(s.user.email || "");
    setGroupId(s.groupAssignments[0]?.group.id || "");
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      const res = await fetch("/api/admin/students", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          editing
            ? { id: editing.id, fullName, phone, email, studentCode, groupId: groupId || null }
            : { fullName, username, password, studentCode, phone, email, groupId: groupId || null }
        ),
      });
      const d = await res.json();
      if (!res.ok) {
        setFormError(d.error || "Xatolik yuz berdi");
      } else {
        setModalOpen(false);
        loadData();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`${name} talabasini o‘chirmoqchimisiz?`)) return;
    await fetch(`/api/admin/students?id=${id}`, { method: "DELETE" });
    loadData();
  };

  const handleDownloadTemplate = () => {
    const csv =
      "fullName,username,password,studentCode,groupName,phone,email\n" +
      "Aliyev Vali,vali_309,Student123!,STU-2026-901,309-guruh,+998901234567,vali@educonnect.uz\n";
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "talabalar_shabloni.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importFile) return;
    setImporting(true);
    setImportResult(null);
    try {
      const fd = new FormData();
      fd.append("file", importFile);
      if (importGroupId) fd.append("defaultGroupId", importGroupId);

      const res = await fetch("/api/admin/students/import", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "Importda xato");
      } else {
        setImportResult(data);
        loadData();
      }
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Talabalar boshqaruvi ({totalStudents.toLocaleString("uz-UZ")})
          </h2>
          <p className="text-xs text-slate-500">
            Talabani guruhga biriktirish yoki ko‘chirish chat a&apos;zoligini avtomatik yangilaydi
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => { setImportResult(null); setImportOpen(true); }}>
            <FileSpreadsheet className="h-4 w-4" /> Excel / CSV import
          </Button>
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" /> Talaba qo‘shish
          </Button>
        </div>
      </div>

      <Card className="p-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="F.I.Sh, login yoki talaba kodi..."
              className="pl-9"
            />
          </div>
          <Select
            value={groupFilter}
            onChange={(e) => {
              setGroupFilter(e.target.value);
              setPage(1);
            }}
            className="sm:w-56"
          >
            <option value="">Barcha guruhlar</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name} ({g.course.name})
              </option>
            ))}
          </Select>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs text-slate-500 dark:border-slate-800">
                <th className="py-3 pr-4">Talaba</th>
                <th className="py-3 pr-4">Kod</th>
                <th className="py-3 pr-4">Guruh</th>
                <th className="py-3 pr-4">Aloqa</th>
                <th className="py-3 pr-4">Holat</th>
                <th className="py-3 text-right">Amallar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    Yuklanmoqda...
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    Talabalar topilmadi
                  </td>
                </tr>
              ) : (
                students.map((s) => {
                  const grp = s.groupAssignments[0]?.group;
                  return (
                    <tr key={s.id}>
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={s.user.fullName} src={s.user.avatarUrl} size="sm" />
                          <div>
                            <div className="font-medium text-slate-900 dark:text-white">
                              {s.user.fullName}
                            </div>
                            <div className="text-xs text-slate-400">@{s.user.username}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs">{s.studentCode}</td>
                      <td className="py-3 pr-4">
                        {grp ? (
                          <Badge variant="blue">{grp.name}</Badge>
                        ) : (
                          <Badge variant="slate">Biriktirilmagan</Badge>
                        )}
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-500">
                        <div>{s.user.phone || "—"}</div>
                        <div>{s.user.email || ""}</div>
                      </td>
                      <td className="py-3 pr-4">
                        {s.user.isBlocked ? (
                          <Badge variant="rose">Bloklangan</Badge>
                        ) : (
                          <Badge variant="green">Faol</Badge>
                        )}
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex gap-1">
                          <Button variant="ghost" size="sm" onClick={() => openEdit(s)}>
                            <Edit3 className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-rose-600 hover:bg-rose-50"
                            onClick={() => handleDelete(s.id, s.user.fullName)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-xs dark:border-slate-800">
            <span className="text-slate-500">
              Sahifa {page} / {totalPages} (Jami: {totalStudents})
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Oldingi
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Keyingi
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Add/Edit Student Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Talabani tahrirlash" : "Yangi talaba qo‘shish"}
        subtitle="Guruh o‘zgartirilganda chat xonalari avtomatik yangilanadi"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700">
              {formError}
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1 sm:col-span-2">
              <label className="text-xs font-medium">F.I.Sh *</label>
              <Input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
            </div>
            {!editing && (
              <>
                <div className="space-y-1">
                  <label className="text-xs font-medium">Login *</label>
                  <Input value={username} onChange={(e) => setUsername(e.target.value)} required />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium">Parol *</label>
                  <Input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
              </>
            )}
            <div className="space-y-1">
              <label className="text-xs font-medium">Talaba ID kodi *</label>
              <Input
                value={studentCode}
                onChange={(e) => setStudentCode(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium">Guruh</label>
              <Select value={groupId} onChange={(e) => setGroupId(e.target.value)}>
                <option value="">Guruhsiz</option>
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name} — {g.course.department.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium">Telefon</label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium">Email</label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Bekor qilish
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saqlanmoqda..." : "Saqlash"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Bulk Excel/CSV Import Modal */}
      <Modal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title="Talabalarni ommaviy import qilish (Excel / CSV)"
        subtitle=".xlsx, .xls yoki .csv fayl yuklang"
      >
        <form onSubmit={handleImportSubmit} className="space-y-4">
          <div className="rounded-xl bg-slate-50 p-3.5 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
            <p className="font-medium">Majburiy ustunlar: fullName, username</p>
            <p className="mt-1">Ixtiyoriy ustunlar: password, studentCode, groupName, phone, email</p>
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="mt-2 inline-flex items-center gap-1.5 font-semibold text-brand-600 hover:underline"
            >
              <Download className="h-3.5 w-3.5" /> Namuna CSV shablonini yuklab olish
            </button>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium">
              Standart guruh (agar faylda groupName ko‘rsatilmagan bo‘lsa)
            </label>
            <Select value={importGroupId} onChange={(e) => setImportGroupId(e.target.value)}>
              <option value="">Tanlanmagan</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium">Faylni tanlang</label>
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={(e) => setImportFile(e.target.files?.[0] || null)}
              className="w-full rounded-xl border border-slate-200 p-2.5 text-xs dark:border-slate-700"
              required
            />
          </div>

          {importResult && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
              <div className="font-semibold">
                Import yakunlandi: {importResult.importedCount} ta qo‘shildi,{" "}
                {importResult.failedCount} ta xatolik.
              </div>
              {importResult.errors.length > 0 && (
                <ul className="mt-2 list-disc pl-4 text-rose-600">
                  {importResult.errors.map((err, idx) => (
                    <li key={idx}>{err}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setImportOpen(false)}>
              Yopish
            </Button>
            <Button type="submit" disabled={importing || !importFile}>
              <Upload className="h-4 w-4" />
              {importing ? "Import qilinmoqda..." : "Importni boshlash"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
