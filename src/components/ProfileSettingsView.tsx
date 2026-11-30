"use client";

import React, { useEffect, useState } from "react";
import { Lock, Moon, Save, Sun, User as UserIcon } from "lucide-react";
import { Avatar, Badge, Button, Card, Input, Textarea } from "@/components/ui/Primitives";
import { useTheme } from "@/components/ThemeProvider";
import { ROLE_LABELS, formatDateTimeUz } from "@/lib/utils";

interface MeData {
  id: string;
  username: string;
  email: string | null;
  fullName: string;
  phone: string | null;
  avatarUrl: string | null;
  role: string;
  lastLoginAt: string | null;
  student?: {
    studentCode: string;
    bio: string | null;
    groupAssignments: {
      group: {
        name: string;
        course: {
          name: string;
          department: {
            name: string;
            faculty: { name: string; institution: { name: string } };
          };
        };
      };
    }[];
  } | null;
  teacher?: {
    employeeCode: string;
    title: string | null;
    specialization: string | null;
    bio: string | null;
  } | null;
}

export function ProfileSettingsView({ mode = "profile" }: { mode?: "profile" | "settings" }) {
  const { theme, setTheme } = useTheme();
  const [me, setMe] = useState<MeData | null>(null);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [bio, setBio] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [status, setStatus] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.user) {
          setMe(d.user);
          setFullName(d.user.fullName || "");
          setPhone(d.user.phone || "");
          setEmail(d.user.email || "");
          setBio(d.user.student?.bio || d.user.teacher?.bio || "");
        }
      });
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatus(null);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          phone,
          email,
          bio,
          ...(newPassword ? { currentPassword, newPassword } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus({ type: "err", text: data.error || "Xatolik yuz berdi" });
      } else {
        setStatus({ type: "ok", text: "Ma'lumotlar muvaffaqiyatli saqlandi." });
        setCurrentPassword("");
        setNewPassword("");
      }
    } finally {
      setSaving(false);
    }
  };

  if (!me) {
    return <div className="p-8 text-sm text-slate-400">Ma&apos;lumotlar yuklanmoqda...</div>;
  }

  const activeGroup = me.student?.groupAssignments?.[0]?.group;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Header Card */}
      <Card className="p-6">
        <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
          <Avatar name={me.fullName} src={me.avatarUrl} size="lg" />
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                {me.fullName}
              </h2>
              <Badge variant="blue">{ROLE_LABELS[me.role]}</Badge>
            </div>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Login: <span className="font-mono font-medium">@{me.username}</span>
              {me.student && ` • Talaba kodi: ${me.student.studentCode}`}
              {me.teacher && ` • Xodim kodi: ${me.teacher.employeeCode}`}
            </p>
            {activeGroup && (
              <p className="mt-1 text-xs text-brand-600 dark:text-brand-400">
                {activeGroup.course.department.faculty.institution.name} •{" "}
                {activeGroup.course.department.faculty.name} • {activeGroup.course.name} •{" "}
                {activeGroup.name}
              </p>
            )}
            {me.lastLoginAt && (
              <p className="mt-1 text-xs text-slate-400">
                Oxirgi kirish: {formatDateTimeUz(me.lastLoginAt)}
              </p>
            )}
          </div>
        </div>
      </Card>

      {mode === "settings" && (
        <Card className="p-6">
          <h3 className="mb-4 text-base font-semibold text-slate-900 dark:text-white">
            Interfeys mavzusi
          </h3>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setTheme("light")}
              className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium transition-all ${
                theme === "light"
                  ? "border-brand-600 bg-brand-50 text-brand-700"
                  : "border-slate-200 dark:border-slate-700"
              }`}
            >
              <Sun className="h-4 w-4" /> Yorug‘ rejim (Light)
            </button>
            <button
              type="button"
              onClick={() => setTheme("dark")}
              className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium transition-all ${
                theme === "dark"
                  ? "border-brand-500 bg-brand-950/60 text-brand-300"
                  : "border-slate-200 dark:border-slate-700"
              }`}
            >
              <Moon className="h-4 w-4" /> Tungi rejim (Dark)
            </button>
          </div>
        </Card>
      )}

      {/* Edit Form */}
      <Card className="p-6">
        <form onSubmit={handleSaveProfile} className="space-y-5">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
            <UserIcon className="h-5 w-5 text-brand-600" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Shaxsiy ma&apos;lumotlar va xavfsizlik
            </h3>
          </div>

          {status && (
            <div
              className={`rounded-xl px-4 py-3 text-sm font-medium ${
                status.type === "ok"
                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                  : "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
              }`}
            >
              {status.text}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">F.I.Sh</label>
              <Input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Telefon</label>
              <Input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+998 90 123 45 67"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-sm font-medium">Email</label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="email@educonnect.uz"
              />
            </div>
            {(me.student || me.teacher) && (
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-sm font-medium">Qisqacha ma&apos;lumot (Bio)</label>
                <Textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="O‘zingiz haqingizda..."
                />
              </div>
            )}
          </div>

          <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
              <Lock className="h-4 w-4 text-slate-400" />
              Parolni yangilash (ixtiyoriy)
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Joriy parol</label>
                <Input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Yangi parol</label>
                <Input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Kamida 6 ta belgi"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? "Saqlanmoqda..." : "O‘zgarishlarni saqlash"}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
