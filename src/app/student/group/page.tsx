"use client";

import React, { useEffect, useState } from "react";
import { Building2, Users } from "lucide-react";
import { Avatar, Badge, Card } from "../../../components/ui/Primitives";

interface GroupMember {
  id: string;
  student: {
    id: string;
    studentCode: string;
    user: {
      id: string;
      fullName: string;
      username: string;
      avatarUrl: string | null;
    };
  };
}

export default function StudentGroupPage() {
  const [group, setGroup] = useState<{
    name: string;
    academicYear: string | null;
    course: {
      name: string;
      department: {
        name: string;
        faculty: { name: string; institution: { name: string } };
      };
    };
    studentAssignments: GroupMember[];
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/student/overview", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setGroup(d.groupAssignment?.group || null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="py-12 text-center text-sm text-slate-400">Yuklanmoqda...</div>;
  if (!group) {
    return (
      <Card className="p-8 text-center text-sm text-slate-500">
        Siz hali biror guruhga biriktirilmagansiz. Administrator bilan bog‘laning.
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-600 text-white">
              <Building2 className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                {group.name}
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                {group.course.department.faculty.institution.name}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Badge variant="blue">{group.course.department.faculty.name}</Badge>
                <Badge variant="slate">{group.course.department.name}</Badge>
                <Badge variant="green">{group.course.name}</Badge>
              </div>
            </div>
          </div>
          {group.academicYear && (
            <Badge variant="purple">O‘quv yili: {group.academicYear}</Badge>
          )}
        </div>
      </Card>

      <Card className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
            <Users className="h-5 w-5 text-brand-600" />
            Guruhdoshlar ({group.studentAssignments.length} nafar)
          </h3>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {group.studentAssignments.map((sa) => (
            <div
              key={sa.id}
              className="flex items-center gap-3 rounded-xl border border-slate-100 p-3 dark:border-slate-800"
            >
              <Avatar name={sa.student.user.fullName} src={sa.student.user.avatarUrl} />
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                  {sa.student.user.fullName}
                </div>
                <div className="truncate text-xs text-slate-500">
                  @{sa.student.user.username} • {sa.student.studentCode}
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
