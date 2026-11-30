"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  BookOpen,
  GraduationCap,
  MessageSquare,
  ShieldCheck,
  Users,
  UsersRound,
} from "lucide-react";
import { Badge, Button, Card } from "../../components/ui/Primitives";
import { formatDateTimeUz } from "../../lib/utils";

interface StatsData {
  stats: {
    totalStudents: number;
    totalTeachers: number;
    totalGroups: number;
    totalSubjects: number;
    totalChatRooms: number;
    activeUsers: number;
    totalMessages: number;
    blockedUsers: number;
  };
  recentLogs: {
    id: string;
    action: string;
    entityType: string;
    details: string | null;
    createdAt: string;
    actor: { fullName: string; username: string } | null;
  }[];
  topChatRooms: {
    id: string;
    name: string;
    teacher: { user: { fullName: string } } | null;
    _count: { messages: number; members: number };
  }[];
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<StatsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/stats", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return <div className="py-12 text-center text-sm text-slate-400">Statistika yuklanmoqda...</div>;
  }

  const cards = [
    {
      label: "Jami talabalar",
      value: data.stats.totalStudents,
      icon: Users,
      color: "bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400",
      href: "/admin/students",
    },
    {
      label: "Jami o‘qituvchilar",
      value: data.stats.totalTeachers,
      icon: GraduationCap,
      color: "bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400",
      href: "/admin/teachers",
    },
    {
      label: "Jami guruhlar",
      value: data.stats.totalGroups,
      icon: UsersRound,
      color: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400",
      href: "/admin/groups",
    },
    {
      label: "Jami fanlar",
      value: data.stats.totalSubjects,
      icon: BookOpen,
      color: "bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400",
      href: "/admin/subjects",
    },
    {
      label: "Jami chat xonalari",
      value: data.stats.totalChatRooms,
      icon: MessageSquare,
      color: "bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400",
      href: "/admin/chats",
    },
    {
      label: "Faol foydalanuvchilar",
      value: data.stats.activeUsers,
      icon: Activity,
      color: "bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400",
      href: "/admin/credentials",
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Stat Cards Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link key={c.label} href={c.href}>
              <Card className="p-5 transition-all hover:-translate-y-0.5 hover:shadow-card">
                <div className="flex items-center justify-between">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${c.color}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
                <div className="mt-4 text-2xl font-bold text-slate-900 dark:text-white">
                  {c.value}
                </div>
                <div className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  {c.label}
                </div>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Quick Actions Banner */}
      <Card className="flex flex-col justify-between gap-4 bg-gradient-to-r from-brand-600 to-blue-700 p-6 text-white sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-bold">Avtomatik Chat Yaratish va Biriktirish</h2>
          <p className="mt-1 text-sm text-blue-100">
            Fan, guruh va o‘qituvchini biriktiring — tizim shu zahoti alohida chat xonasi
            yaratib, talabalarni qo‘shadi.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link href="/admin/subjects">
            <Button className="bg-white text-brand-700 hover:bg-blue-50">
              Fan va chat biriktirish
            </Button>
          </Link>
          <Link href="/admin/students">
            <Button variant="outline" className="border-white/30 bg-white/10 text-white hover:bg-white/20">
              Talaba qo‘shish
            </Button>
          </Link>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Top Chat Rooms */}
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Faol chat xonalari
            </h3>
            <Link
              href="/admin/chats"
              className="text-xs font-medium text-brand-600 hover:underline"
            >
              Barchasi →
            </Link>
          </div>
          <div className="space-y-2.5">
            {data.topChatRooms.map((room) => (
              <Link
                key={room.id}
                href={`/admin/chats/${room.id}`}
                className="flex items-center justify-between rounded-xl border border-slate-100 p-3 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                    {room.name}
                  </div>
                  <div className="text-xs text-slate-500">
                    O‘qituvchi: {room.teacher?.user.fullName || "Belgilanmagan"}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Badge variant="blue">{room._count.members} a&apos;zo</Badge>
                  <Badge variant="slate">{room._count.messages} xabar</Badge>
                </div>
              </Link>
            ))}
          </div>
        </Card>

        {/* Recent Audit Logs */}
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <ShieldCheck className="h-4 w-4 text-brand-600" />
              Xavfsizlik va tizim jurnali
            </h3>
            <Link
              href="/admin/reports"
              className="text-xs font-medium text-brand-600 hover:underline"
            >
              Hisobotlar →
            </Link>
          </div>
          <div className="max-h-80 space-y-2.5 overflow-y-auto pr-1">
            {data.recentLogs.slice(0, 10).map((log) => (
              <div
                key={log.id}
                className="flex items-start justify-between gap-3 rounded-xl bg-slate-50/80 p-3 text-xs dark:bg-slate-800/50"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-slate-800 dark:text-slate-200">
                    {log.action}
                  </div>
                  <p className="mt-0.5 text-slate-500 dark:text-slate-400">
                    {log.details || log.entityType}
                    {log.actor ? ` — ${log.actor.fullName}` : ""}
                  </p>
                </div>
                <span className="shrink-0 text-[11px] text-slate-400">
                  {formatDateTimeUz(log.createdAt)}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
