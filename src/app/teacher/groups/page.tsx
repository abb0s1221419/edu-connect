"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { MessageSquare, UsersRound } from "lucide-react";
import { Badge, Button, Card } from "../../../components/ui/Primitives";

interface Assignment {
  id: string;
  subject: { name: string };
  group: {
    id: string;
    name: string;
    academicYear: string | null;
    course: {
      name: string;
      department: {
        name: string;
        faculty: { name: string; institution: { name: string } };
      };
    };
    studentAssignments: { id: string }[];
  };
  chatRoom: { id: string; name: string } | null;
}

export default function TeacherGroupsPage() {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/teacher/overview", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setAssignments(d.assignments || []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="py-12 text-center text-sm text-slate-400">Yuklanmoqda...</div>;

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-slate-900 dark:text-white">
        Mening guruhlarim
      </h2>
      {assignments.length === 0 ? (
        <Card className="p-8 text-center text-sm text-slate-500">
          Biriktirilgan guruhlar topilmadi.
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {assignments.map((a) => (
            <Card key={a.id} className="p-5 space-y-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950/60">
                    <UsersRound className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-white">{a.group.name}</h3>
                    <p className="text-xs text-slate-500">Fan: {a.subject.name}</p>
                  </div>
                </div>
                <Badge variant="green">{a.group.studentAssignments.length} talaba</Badge>
              </div>
              <div className="text-xs text-slate-500 space-y-1">
                <div>{a.group.course.department.faculty.institution.name}</div>
                <div>
                  {a.group.course.department.faculty.name} • {a.group.course.department.name} •{" "}
                  {a.group.course.name}
                </div>
              </div>
              {a.chatRoom && (
                <Link href={`/teacher/chats/${a.chatRoom.id}`} className="block">
                  <Button variant="secondary" className="w-full">
                    <MessageSquare className="h-4 w-4" />
                    {a.chatRoom.name}
                  </Button>
                </Link>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
