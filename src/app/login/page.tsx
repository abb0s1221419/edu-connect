"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  MessageSquareText,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
  Sun,
  Moon,
} from "lucide-react";
import { Button, Input } from "../../components/ui/Primitives";
import { useTheme } from "../../components/ThemeProvider";

export default function LoginPage() {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Tizimga kirishda xatolik yuz berdi.");
        setLoading(false);
        return;
      }

      router.push(data.redirectTo || "/");
      router.refresh();
    } catch {
      setError("Server bilan bog‘lanishda xato yuz berdi.");
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen bg-gradient-to-br from-slate-50 via-brand-50/40 to-white dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      {/* Theme Toggle */}
      <button
        type="button"
        onClick={toggleTheme}
        aria-label="Mavzuni o‘zgartirish"
        className="absolute right-5 top-5 z-20 flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white/80 text-slate-600 shadow-sm backdrop-blur hover:bg-white dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-300"
      >
        {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
      </button>

      {/* Left Showcase Panel */}
      <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-gradient-to-br from-brand-700 via-brand-600 to-blue-800 p-12 text-white lg:flex">
        <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-sky-400/20 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-md ring-1 ring-white/25">
            <GraduationCap className="h-7 w-7 text-white" />
          </div>
          <div>
            <span className="text-xl font-bold tracking-tight">EDU CONNECT</span>
            <p className="text-xs text-blue-100">Ta&apos;lim Chat Platformasi</p>
          </div>
        </div>

        <div className="relative z-10 max-w-lg space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-medium backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5" />
            Zamonaviy EdTech Muloqot Tizimi
          </div>
          <h1 className="text-4xl font-bold leading-tight tracking-tight">
            Guruhlar va fanlar bo‘yicha xavfsiz, tezkor akademik muloqot
          </h1>
          <p className="text-base leading-relaxed text-blue-100">
            Universitet, maktab, kollej va litseylar uchun maxsus ishlab chiqilgan
            yagona platforma. Har bir fan va guruh uchun avtomatik chat xonalari,
            real-time xabarlar va qat&apos;iy rol nazorati.
          </p>

          <div className="grid grid-cols-2 gap-4 pt-4">
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md">
              <MessageSquareText className="mb-2 h-6 w-6 text-sky-200" />
              <div className="text-sm font-semibold">Avtomatik Chatlar</div>
              <p className="mt-1 text-xs text-blue-100">
                Har bir guruh va fan uchun izolyatsiyalangan xonalar
              </p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md">
              <ShieldCheck className="mb-2 h-6 w-6 text-emerald-300" />
              <div className="text-sm font-semibold">RBAC Xavfsizlik</div>
              <p className="mt-1 text-xs text-blue-100">
                Server tomonlama himoya va shaxsiy sessiya nazorati
              </p>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-xs text-blue-200">
          © {new Date().getFullYear()} EDU CONNECT. Barcha huquqlar himoyalangan.
        </div>
      </div>

      {/* Right Login Form */}
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-12">
        <div className="w-full max-w-md space-y-8 animate-slide-up">
          <div className="text-center lg:text-left">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-lg shadow-brand-600/25 lg:hidden">
              <GraduationCap className="h-8 w-8" />
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Tizimga kirish
            </h2>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Shaxsiy login va parolingiz orqali kabinetingizga kiring. Tizim rolingizni
              avtomatik aniqlaydi.
            </p>
          </div>

          <div className="rounded-3xl border border-slate-200/80 bg-white p-7 shadow-card dark:border-slate-800 dark:bg-slate-900">
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300">
                  {error}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  Login yoki username
                </label>
                <div className="relative">
                  <UserIcon className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <Input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Masalan: talaba1 yoki aliyev"
                    className="pl-10"
                    autoComplete="username"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  Parol
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <Input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="pl-10 pr-10"
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-2.5 rounded-md p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    aria-label={showPassword ? "Parolni yashirish" : "Parolni ko‘rsatish"}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <Button type="submit" disabled={loading} className="w-full h-11 text-base">
                {loading ? "Tekshirilmoqda..." : "Kirish"}
              </Button>
            </form>

            <div className="mt-6 flex items-start gap-2.5 rounded-xl bg-slate-50 p-3.5 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-400">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400" />
              <span>
                Akkauntlar faqat ta&apos;lim muassasasi administratori tomonidan beriladi.
                Login yoki parolni unutgan bo‘lsangiz, adminga murojaat qiling.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
