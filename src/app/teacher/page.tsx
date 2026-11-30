"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, MessageSquare, Users, UsersRound } from "lucide-react";
import { Badge, Button, Card } from "../../components/ui/Primitives";
import { formatTimeUz } from "../../lib/utils";

interface TeacherAssignmentItem {
  id: string;
  subject: { id: string; name: string; code: string | null };
  group: {
    id: string;
    name: string;
    course: {
      name: string;
      department: {
        name: string;
        faculty: { name: string; institution: { name: string } };
      };
    };
    studentAssignments: { student: { id: string } }[];
  };
  chatRoom: {
    id: string;
    name: string;
    lastMessageAt: string | null;
    _count: { messages: number; members: number };
  } | null;
}

export default function TeacherDashboardPage() {
  const [assignments, setAssignments] = useState<TeacherAssignmentItem[]>([]);
  const [canManageStudents, setCanManageStudents] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/teacher/overview", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        setAssignments(d.assignments || []);
        setCanManageStudents(Boolean(d.canManageStudents));
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="py-12 text-center text-sm text-slate-400">Yuklanmoqda...</div>;

  const uniqueGroups = new Set(assignments.map((a) => a.group.id)).size;
  const uniqueSubjects = new Set(assignments.map((a) => a.subject.id)).size;
  const uniqueStudents = new Set(
    assignments.flatMap((a) => a.group.studentAssignments.map((sa) => sa.student.id))
  ).size;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="rounded-3xl bg-gradient-to-r from-brand-700 to-blue-600 p-6 text-white shadow-card sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <Badge className="border-white/20 bg-white/15 text-white">
              O‘qituvchi Boshqaruv Paneli
            </Badge>
            <h2 className="mt-3 text-2xl font-bold sm:text-3xl">
              Darslar va Guruh Chatlari
            </h2>
            <p className="mt-1 text-sm text-blue-100">
              Sizga biriktirilgan guruhlar, fanlar va real-time chat xonalarini boshqaring.
              {canManageStudents && " (Talabalarni boshqarish ruxsati yoqilgan)"}
            </p>
          </div>
          <Link href="/teacher/chats">
            <Button className="bg-white text-brand-700 hover:bg-blue-50">
              <MessageSquare className="h-4 w-4" /> Chatlarni ochish
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <div className="flex items-center justify-between text-slate-500 text-sm">
            <span>Biriktirilgan guruhlar</span>
            <UsersRound className="h-5 w-5 text-brand-600" />
          </div>
          <div className="mt-2 text-2xl font-bold">{uniqueGroups}</div>
        </Card>
        <Card className="p-5">
          <div className="flex items-center justify-between text-slate-500 text-sm">
            <span>Fanlar soni</span>
            <BookOpen className="h-5 w-5 text-violet-600" />
          </div>
          <div className="mt-2 text-2xl font-bold">{uniqueSubjects}</div>
        </Card>
        <Card className="p-5">
          <div className="flex items-center justify-between text-slate-500 text-sm">
            <span>Chat xonalari</span>
            <MessageSquare className="h-5 w-5 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold">{assignments.length}</div>
        </Card>
        <Card className="p-5">
          <div className="flex items-center justify-between text-slate-500 text-sm">
            <span>Jami talabalar</span>
            <Users className="h-5 w-5 text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-bold">{uniqueStudents}</div>
        </Card>
      </div>

      <div>
        <h3 className="mb-3 text-base font-bold text-slate-900 dark:text-white">
          Faol chat xonalari
        </h3>
        {assignments.length === 0 ? (
          <Card className="p-8 text-center text-sm text-slate-500">
            Sizga hali hech qanday guruh yoki fan biriktirilmagan.
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {assignments.map((a) => (
              <Card key={a.id} className="flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-center justify-between">
                    <Badge variant="blue">{a.group.name}</Badge>
                    {a.chatRoom?.lastMessageAt && (
                      <span className="text-[11px] text-slate-400">
                        {formatTimeUz(a.chatRoom.lastMessageAt)}
                      </span>
                    )}
                  </div>
                  <h4 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
                    {a.chatRoom?.name || `${a.group.name} | ${a.subject.name}`}
                  </h4>
                  <p className="mt-1 text-xs text-slate-500">
                    {a.group.course.department.faculty.institution.name} • {a.group.course.name}
                  </p>
                  <div className="mt-3 flex gap-3 text-xs text-slate-500">
                    <span>{a.group.studentAssignments.length} ta talaba</span>
                    <span>•</span>
                    <span>{a.chatRoom?._count.messages ?? 0} ta xabar</span>
                  </div>
                </div>
                {a.chatRoom && (
                  <Link href={`/teacher/chats/${a.chatRoom.id}`} className="mt-4 block">
                    <Button variant="secondary" className="w-full justify-between">
                      <span>Chatni boshqarish</span>
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
