"use client";

import React, { useEffect, useState } from "react";
import { BarChart3, Download, ShieldCheck } from "lucide-react";
import { Badge, Button, Card } from "../../../components/ui/Primitives";
import { formatDateTimeUz } from "../../../lib/utils";

interface ReportPayload {
  stats: {
    totalStudents: number;
    totalTeachers: number;
    totalGroups: number;
    totalSubjects: number;
    totalChatRooms: number;
    activeUsers: number;
    totalMessages: number;
    blockedUsers: number;
    totalInstitutions: number;
  };
  recentLogs: {
    id: string;
    action: string;
    entityType: string;
    details: string | null;
    ipAddress: string | null;
    createdAt: string;
    actor: { fullName: string; username: string; role: string } | null;
  }[];
  topChatRooms: {
    id: string;
    name: string;
    group: { name: string };
    subject: { name: string };
    teacher: { user: { fullName: string } } | null;
    _count: { messages: number; members: number };
  }[];
}

export default function AdminReportsPage() {
  const [data, setData] = useState<ReportPayload | null>(null);

  useEffect(() => {
    fetch("/api/admin/stats", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setData(d));
  }, []);

  const exportCsv = () => {
    if (!data) return;
    const header = "Vaqt,Harakat,Obyekt,Tafsilot,Ijrochi,IP\n";
    const rows = data.recentLogs
      .map((l) =>
        [
          formatDateTimeUz(l.createdAt),
          l.action,
          l.entityType,
          `"${(l.details || "").replace(/"/g, '""')}"`,
          l.actor?.fullName || "Tizim",
          l.ipAddress || "",
        ].join(",")
      )
      .join("\n");

    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "edu-connect-hisobot.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!data) {
    return <div className="py-12 text-center text-sm text-slate-400">Yuklanmoqda...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Platforma hisobotlari va Audit Jurnali
          </h2>
          <p className="text-xs text-slate-500">
            Umumiy ko‘rsatkichlar va xavfsizlik hodisalari tahlili
          </p>
        </div>
        <Button variant="outline" onClick={exportCsv}>
          <Download className="h-4 w-4" /> CSV eksport
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <div className="text-xs text-slate-500">Jami yuborilgan xabarlar</div>
          <div className="mt-2 text-2xl font-bold">{data.stats.totalMessages}</div>
        </Card>
        <Card className="p-5">
          <div className="text-xs text-slate-500">Ta&apos;lim muassasalari</div>
          <div className="mt-2 text-2xl font-bold">{data.stats.totalInstitutions}</div>
        </Card>
        <Card className="p-5">
          <div className="text-xs text-slate-500">Bloklangan akkauntlar</div>
          <div className="mt-2 text-2xl font-bold text-rose-600">
            {data.stats.blockedUsers}
          </div>
        </Card>
        <Card className="p-5">
          <div className="text-xs text-slate-500">24 soatlik faollar</div>
          <div className="mt-2 text-2xl font-bold text-emerald-600">
            {data.stats.activeUsers}
          </div>
        </Card>
      </div>

      <Card className="p-5">
        <h3 className="mb-4 flex items-center gap-2 text-base font-bold">
          <BarChart3 className="h-5 w-5 text-brand-600" /> Chat xonalari faolligi
        </h3>
        <div className="space-y-3">
          {data.topChatRooms.map((r) => {
            const maxMsgs = Math.max(
              1,
              ...data.topChatRooms.map((x) => x._count.messages)
            );
            const pct = Math.round((r._count.messages / maxMsgs) * 100);
            return (
              <div key={r.id} className="space-y-1">
                <div className="flex justify-between text-xs font-medium">
                  <span>{r.name}</span>
                  <span className="text-slate-500">
                    {r._count.messages} xabar • {r._count.members} a&apos;zo
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-brand-600"
                    style={{ width: `${Math.max(4, pct)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <Card className="p-5">
        <h3 className="mb-4 flex items-center gap-2 text-base font-bold">
          <ShieldCheck className="h-5 w-5 text-brand-600" /> Oxirgi audit yozuvlari
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-slate-500 dark:border-slate-800">
                <th className="py-2.5 pr-4">Vaqt</th>
                <th className="py-2.5 pr-4">Harakat</th>
                <th className="py-2.5 pr-4">Tafsilot</th>
                <th className="py-2.5 pr-4">Ijrochi</th>
                <th className="py-2.5">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.recentLogs.map((l) => (
                <tr key={l.id}>
                  <td className="py-2.5 pr-4 whitespace-nowrap text-slate-400">
                    {formatDateTimeUz(l.createdAt)}
                  </td>
                  <td className="py-2.5 pr-4">
                    <Badge variant="slate">{l.action}</Badge>
                  </td>
                  <td className="py-2.5 pr-4 text-slate-600 dark:text-slate-300">
                    {l.details || l.entityType}
                  </td>
                  <td className="py-2.5 pr-4 font-medium">
                    {l.actor ? `${l.actor.fullName} (@${l.actor.username})` : "Tizim"}
                  </td>
                  <td className="py-2.5 font-mono text-slate-400">{l.ipAddress || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
