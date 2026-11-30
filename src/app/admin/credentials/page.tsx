"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Ban, CheckCircle2, KeyRound, Search, ShieldAlert } from "lucide-react";
import { Badge, Button, Card, Input, Modal, Select } from "../../../components/ui/Primitives";
import { formatDateTimeUz, ROLE_LABELS } from "../../../lib/utils";

interface UserCred {
  id: string;
  username: string;
  fullName: string;
  email: string | null;
  role: string;
  isActive: boolean;
  isBlocked: boolean;
  blockedUntil: string | null;
  blockReason: string | null;
  lastLoginAt: string | null;
}

export default function AdminCredentialsPage() {
  const [users, setUsers] = useState<UserCred[]>([]);
  const [totalUsers, setTotalUsers] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [loading, setLoading] = useState(true);

  // Reset Password Modal
  const [pwUser, setPwUser] = useState<UserCred | null>(null);
  const [newPassword, setNewPassword] = useState("");

  // Block Modal
  const [blockUser, setBlockUser] = useState<UserCred | null>(null);
  const [blockHours, setBlockHours] = useState("24");
  const [blockReason, setBlockReason] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search.trim()) params.set("q", search.trim());
    if (roleFilter) params.set("role", roleFilter);
    params.set("page", String(page));
    params.set("limit", "50");

    const res = await fetch(`/api/admin/credentials?${params.toString()}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const d = await res.json();
      setUsers(d.users || []);
      setTotalUsers(d.total ?? (d.users || []).length);
      setTotalPages(d.totalPages ?? 1);
    }
    setLoading(false);
  }, [search, roleFilter, page]);

  useEffect(() => {
    load();
  }, [load]);

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pwUser) return;
    const res = await fetch("/api/admin/credentials", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: pwUser.id,
        action: "RESET_PASSWORD",
        newPassword,
      }),
    });
    if (res.ok) {
      setPwUser(null);
      setNewPassword("");
      alert("Parol muvaffaqiyatli yangilandi va eski sessiyalar yakunlandi.");
    } else {
      const d = await res.json();
      alert(d.error || "Xatolik");
    }
  };

  const handleBlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!blockUser) return;
    const res = await fetch("/api/admin/credentials", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: blockUser.id,
        action: "BLOCK",
        blockHours: Number(blockHours) || 0,
        blockReason,
      }),
    });
    if (res.ok) {
      setBlockUser(null);
      setBlockReason("");
      load();
    } else {
      const d = await res.json();
      alert(d.error || "Xatolik");
    }
  };

  const handleUnblock = async (userId: string) => {
    await fetch("/api/admin/credentials", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, action: "UNBLOCK" }),
    });
    load();
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Login va parollar nazorati
        </h2>
        <p className="text-xs text-slate-500">
          Parollarni tiklash, foydalanuvchilarni vaqtincha bloklash va faol sessiyalarni
          bekor qilish
        </p>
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
              placeholder="F.I.Sh yoki login bo‘yicha qidirish..."
              className="pl-9"
            />
          </div>
          <Select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            className="sm:w-48"
          >
            <option value="">Barcha rollar</option>
            <option value="ADMIN">Super Admin</option>
            <option value="TEACHER">O‘qituvchi</option>
            <option value="STUDENT">Talaba</option>
          </Select>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs text-slate-500 dark:border-slate-800">
                <th className="py-3 pr-4">Foydalanuvchi</th>
                <th className="py-3 pr-4">Login</th>
                <th className="py-3 pr-4">Rol</th>
                <th className="py-3 pr-4">Oxirgi kirish</th>
                <th className="py-3 pr-4">Holat</th>
                <th className="py-3 text-right">Boshqarish</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    Yuklanmoqda...
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 pr-4 font-medium text-slate-900 dark:text-white">
                      {u.fullName}
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs text-brand-600 dark:text-brand-400">
                      @{u.username}
                    </td>
                    <td className="py-3 pr-4">
                      <Badge
                        variant={
                          u.role === "ADMIN"
                            ? "purple"
                            : u.role === "TEACHER"
                            ? "amber"
                            : "blue"
                        }
                      >
                        {ROLE_LABELS[u.role]}
                      </Badge>
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-500">
                      {u.lastLoginAt ? formatDateTimeUz(u.lastLoginAt) : "Kirilmagan"}
                    </td>
                    <td className="py-3 pr-4">
                      {u.isBlocked ? (
                        <Badge variant="rose">
                          <ShieldAlert className="h-3 w-3" /> Bloklangan
                        </Badge>
                      ) : (
                        <Badge variant="green">Faol</Badge>
                      )}
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setPwUser(u);
                            setNewPassword("");
                          }}
                        >
                          <KeyRound className="h-3.5 w-3.5" /> Parol tiklash
                        </Button>
                        {u.role !== "ADMIN" &&
                          (u.isBlocked ? (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => handleUnblock(u.id)}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" /> Ochish
                            </Button>
                          ) : (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-rose-600 hover:bg-rose-50"
                              onClick={() => setBlockUser(u)}
                            >
                              <Ban className="h-3.5 w-3.5" /> Bloklash
                            </Button>
                          ))}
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
              Sahifa {page} / {totalPages} (Jami: {totalUsers})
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

      {/* Reset Password Modal */}
      <Modal
        open={Boolean(pwUser)}
        onClose={() => setPwUser(null)}
        title="Parolni tiklash"
        subtitle={pwUser ? `${pwUser.fullName} (@${pwUser.username})` : ""}
      >
        <form onSubmit={handleResetPassword} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-medium">Yangi parol (kamida 6 belgi) *</label>
            <Input
              type="text"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Yangi parol kiriting"
              minLength={6}
              required
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setPwUser(null)}>
              Bekor qilish
            </Button>
            <Button type="submit">Saqlash va tiklash</Button>
          </div>
        </form>
      </Modal>

      {/* Block Modal */}
      <Modal
        open={Boolean(blockUser)}
        onClose={() => setBlockUser(null)}
        title="Foydalanuvchini vaqtincha bloklash"
        subtitle={blockUser ? `${blockUser.fullName} (@${blockUser.username})` : ""}
      >
        <form onSubmit={handleBlockSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-medium">Bloklash muddati</label>
            <Select value={blockHours} onChange={(e) => setBlockHours(e.target.value)}>
              <option value="1">1 soat</option>
              <option value="24">24 soat (1 kun)</option>
              <option value="168">7 kun</option>
              <option value="0">Cheklanmagan (admin ochmaguncha)</option>
            </Select>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium">Sabab</label>
            <Input
              value={blockReason}
              onChange={(e) => setBlockReason(e.target.value)}
              placeholder="Masalan: Qoidalarni buzgani uchun"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setBlockUser(null)}>
              Bekor qilish
            </Button>
            <Button type="submit" variant="danger">
              Bloklash
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
