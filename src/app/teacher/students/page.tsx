"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Search, ShieldCheck } from "lucide-react";
import { Avatar, Badge, Card, Input, Select } from "../../../components/ui/Primitives";

interface StudentRow {
  studentId: string;
  studentCode: string;
  fullName: string;
  username: string;
  avatarUrl: string | null;
  phone: string | null;
  groupName: string;
  subjectName: string;
}

export default function TeacherStudentsPage() {
  const [rows, setRows] = useState<StudentRow[]>([]);
  const [canManage, setCanManage] = useState(false);
  const [search, setSearch] = useState("");
  const [groupFilter, setGroupFilter] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/teacher/overview", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        setCanManage(Boolean(d.canManageStudents));
        const collected: StudentRow[] = [];
        for (const a of d.assignments || []) {
          for (const sa of a.group.studentAssignments || []) {
            collected.push({
              studentId: sa.student.id,
              studentCode: sa.student.studentCode,
              fullName: sa.student.user.fullName,
              username: sa.student.user.username,
              avatarUrl: sa.student.user.avatarUrl,
              phone: sa.student.user.phone,
              groupName: a.group.name,
              subjectName: a.subject.name,
            });
          }
        }
        setRows(collected);
      })
      .finally(() => setLoading(false));
  }, []);

  const groupNames = useMemo(
    () => Array.from(new Set(rows.map((r) => r.groupName))),
    [rows]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (groupFilter && r.groupName !== groupFilter) return false;
      if (!q) return true;
      return (
        r.fullName.toLowerCase().includes(q) ||
        r.username.toLowerCase().includes(q) ||
        r.studentCode.toLowerCase().includes(q)
      );
    });
  }, [rows, search, groupFilter]);

  if (loading) return <div className="py-12 text-center text-sm text-slate-400">Yuklanmoqda...</div>;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Talabalar ro‘yxati
          </h2>
          <p className="text-xs text-slate-500">
            Faqat sizga biriktirilgan guruhlar talabalari ko‘rsatilmoqda
          </p>
        </div>
        {canManage && (
          <Badge variant="green">
            <ShieldCheck className="h-3.5 w-3.5" /> Talaba a&apos;zoligini boshqarish ruxsati faol
          </Badge>
        )}
      </div>

      <Card className="p-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="F.I.Sh, login yoki talaba ID bo‘yicha qidirish..."
              className="pl-9"
            />
          </div>
          <Select
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value)}
            className="sm:w-52"
          >
            <option value="">Barcha guruhlar</option>
            {groupNames.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </Select>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs text-slate-500 dark:border-slate-800">
                <th className="py-3 pr-4">Talaba</th>
                <th className="py-3 pr-4">Talaba kodi</th>
                <th className="py-3 pr-4">Guruh</th>
                <th className="py-3 pr-4">Fan</th>
                <th className="py-3">Telefon</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((r, i) => (
                <tr key={`${r.studentId}-${r.subjectName}-${i}`}>
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={r.fullName} src={r.avatarUrl} size="sm" />
                      <div>
                        <div className="font-medium text-slate-900 dark:text-white">
                          {r.fullName}
                        </div>
                        <div className="text-xs text-slate-400">@{r.username}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 pr-4 font-mono text-xs">{r.studentCode}</td>
                  <td className="py-3 pr-4">
                    <Badge variant="blue">{r.groupName}</Badge>
                  </td>
                  <td className="py-3 pr-4 text-xs text-slate-600 dark:text-slate-300">
                    {r.subjectName}
                  </td>
                  <td className="py-3 text-xs text-slate-500">{r.phone || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
