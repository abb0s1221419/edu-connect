"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Edit3, Plus, Search, ShieldCheck, Trash2 } from "lucide-react";
import { Avatar, Badge, Button, Card, Input, Modal } from "../../../components/ui/Primitives";

interface TeacherItem {
  id: string;
  employeeCode: string;
  title: string | null;
  specialization: string | null;
  canManageStudents: boolean;
  user: {
    id: string;
    username: string;
    email: string | null;
    fullName: string;
    phone: string | null;
    avatarUrl: string | null;
    isBlocked: boolean;
  };
  assignments: {
    group: { name: string };
    subject: { name: string };
  }[];
  _count: { chatRooms: number };
}

export default function AdminTeachersPage() {
  const [teachers, setTeachers] = useState<TeacherItem[]>([]);
  const [totalTeachers, setTotalTeachers] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TeacherItem | null>(null);
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [employeeCode, setEmployeeCode] = useState("");
  const [title, setTitle] = useState("O‘qituvchi");
  const [specialization, setSpecialization] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [canManageStudents, setCanManageStudents] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search.trim()) params.set("q", search.trim());
    params.set("page", String(page));
    params.set("limit", "50");
    const res = await fetch(`/api/admin/teachers?${params.toString()}`, { cache: "no-store" });
    if (res.ok) {
      const td = await res.json();
      setTeachers(td.teachers || []);
      setTotalTeachers(td.total ?? (td.teachers || []).length);
      setTotalPages(td.totalPages ?? 1);
    }
    setLoading(false);
  }, [search, page]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setFullName("");
    setUsername("");
    setPassword("");
    setEmployeeCode(`TCH-${Date.now().toString().slice(-4)}`);
    setTitle("Katta o‘qituvchi");
    setSpecialization("");
    setPhone("");
    setEmail("");
    setCanManageStudents(false);
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (t: TeacherItem) => {
    setEditing(t);
    setFullName(t.user.fullName);
    setUsername(t.user.username);
    setPassword("");
    setEmployeeCode(t.employeeCode);
    setTitle(t.title || "");
    setSpecialization(t.specialization || "");
    setPhone(t.user.phone || "");
    setEmail(t.user.email || "");
    setCanManageStudents(t.canManageStudents);
    setError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/teachers", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          editing
            ? {
                id: editing.id,
                fullName,
                phone,
                email,
                employeeCode,
                title,
                specialization,
                canManageStudents,
              }
            : {
                fullName,
                username,
                password,
                employeeCode,
                title,
                specialization,
                phone,
                email,
                canManageStudents,
              }
        ),
      });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error || "Xatolik");
      } else {
        setModalOpen(false);
        load();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`${name} o‘qituvchisini o‘chirmoqchimisiz?`)) return;
    await fetch(`/api/admin/teachers?id=${id}`, { method: "DELETE" });
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            O‘qituvchilar ({totalTeachers.toLocaleString("uz-UZ")})
          </h2>
          <p className="text-xs text-slate-500">
            O‘qituvchi qo‘shish, tahrirlash va chat talabalarini boshqarish ruxsatini berish
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" /> O‘qituvchi qo‘shish
        </Button>
      </div>

      <Card className="p-4">
        <div className="relative mb-4 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="F.I.Sh, login, xodim kodi yoki mutaxassislik..."
            className="pl-9"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs text-slate-500 dark:border-slate-800">
                <th className="py-3 pr-4">O‘qituvchi</th>
                <th className="py-3 pr-4">Lavozim / Fan</th>
                <th className="py-3 pr-4">Chatlar</th>
                <th className="py-3 pr-4">Talaba boshqaruvi</th>
                <th className="py-3 text-right">Amallar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-400">
                    Yuklanmoqda...
                  </td>
                </tr>
              ) : (
                teachers.map((t) => (
                  <tr key={t.id}>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={t.user.fullName} src={t.user.avatarUrl} size="sm" />
                        <div>
                          <div className="font-medium text-slate-900 dark:text-white">
                            {t.user.fullName}
                          </div>
                          <div className="text-xs text-slate-400">
                            @{t.user.username} • {t.employeeCode}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-xs">
                      <div className="font-medium">{t.title || "O‘qituvchi"}</div>
                      <div className="text-slate-400">{t.specialization || "—"}</div>
                    </td>
                    <td className="py-3 pr-4">
                      <Badge variant="blue">{t._count.chatRooms} ta chat</Badge>
                    </td>
                    <td className="py-3 pr-4">
                      {t.canManageStudents ? (
                        <Badge variant="green">
                          <ShieldCheck className="h-3 w-3" /> Ruxsat berilgan
                        </Badge>
                      ) : (
                        <Badge variant="slate">Faqat ko‘rish</Badge>
                      )}
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex gap-1">
                        <Button variant="ghost" size="sm" onClick={() => openEdit(t)}>
                          <Edit3 className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-rose-600 hover:bg-rose-50"
                          onClick={() => handleDelete(t.id, t.user.fullName)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-xs dark:border-slate-800">
            <span className="text-slate-500">
              Sahifa {page} / {totalPages} (Jami: {totalTeachers})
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

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "O‘qituvchini tahrirlash" : "Yangi o‘qituvchi qo‘shish"}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {error && (
            <div className="rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700">
              {error}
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
              <label className="text-xs font-medium">Xodim kodi *</label>
              <Input
                value={employeeCode}
                onChange={(e) => setEmployeeCode(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium">Unvon / Lavozim</label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <label className="text-xs font-medium">Mutaxassislik</label>
              <Input
                value={specialization}
                onChange={(e) => setSpecialization(e.target.value)}
              />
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

          <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 p-3 text-xs font-medium dark:border-slate-700">
            <input
              type="checkbox"
              checked={canManageStudents}
              onChange={(e) => setCanManageStudents(e.target.checked)}
              className="h-4 w-4 rounded text-brand-600"
            />
            <span>O‘z chatlaridagi talaba a&apos;zoligini boshqarishga ruxsat berish</span>
          </label>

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
    </div>
  );
}
