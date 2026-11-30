"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Building2,
  GraduationCap,
  MessageSquare,
  Users,
} from "lucide-react";
import { Badge, Button, Card } from "../../components/ui/Primitives";
import { formatTimeUz } from "../../lib/utils";

interface StudentOverview {
  groupAssignment: {
    group: {
      id: string;
      name: string;
      academicYear: string | null;
      course: {
        name: string;
        department: {
          name: string;
          faculty: {
            name: string;
            institution: { name: string };
          };
        };
      };
      studentAssignments: { id: string }[];
      teacherAssignments: {
        id: string;
        subject: { id: string; name: string; code: string | null };
        teacher: { user: { fullName: string } };
        chatRoom: {
          id: string;
          name: string;
          lastMessageAt: string | null;
          _count: { messages: number; members: number };
        } | null;
      }[];
    };
  } | null;
}

export default function StudentDashboardPage() {
  const [data, setData] = useState<StudentOverview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/student/overview", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="py-12 text-center text-sm text-slate-400">Yuklanmoqda...</div>;
  }

  const group = data?.groupAssignment?.group;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Hero Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-brand-600 via-brand-600 to-blue-700 p-6 text-white shadow-card sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium">
              <GraduationCap className="h-3.5 w-3.5" />
              {group ? group.course.department.faculty.institution.name : "Talaba kabineti"}
            </div>
            <h2 className="mt-3 text-2xl font-bold sm:text-3xl">
              {group ? `${group.name} — O‘quv Markazi` : "Guruhga hali biriktirilmagansiz"}
            </h2>
            {group && (
              <p className="mt-1.5 text-sm text-blue-100">
                {group.course.department.faculty.name} • {group.course.department.name} •{" "}
                {group.course.name}
              </p>
            )}
          </div>
          <Link href="/student/chats">
            <Button className="bg-white text-brand-700 hover:bg-blue-50">
              <MessageSquare className="h-4 w-4" /> Chatlarga o‘tish
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats */}
      {group && (
        <div className="grid gap-4 sm:grid-cols-3">
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-500">Guruhim</span>
              <Building2 className="h-5 w-5 text-brand-600" />
            </div>
            <div className="mt-2 text-2xl font-bold">{group.name}</div>
            <p className="mt-1 text-xs text-slate-400">{group.course.name}</p>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-500">Guruhdoshlar</span>
              <Users className="h-5 w-5 text-emerald-600" />
            </div>
            <div className="mt-2 text-2xl font-bold">{group.studentAssignments.length}</div>
            <p className="mt-1 text-xs text-slate-400">Faol talabalar</p>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-500">Fanlar va chatlar</span>
              <BookOpen className="h-5 w-5 text-violet-600" />
            </div>
            <div className="mt-2 text-2xl font-bold">{group.teacherAssignments.length}</div>
            <p className="mt-1 text-xs text-slate-400">Avtomatik chat xonalari</p>
          </Card>
        </div>
      )}

      {/* Subject Chat Rooms */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Sizning fan chat xonalaringiz
          </h3>
          <Link
            href="/student/subjects"
            className="text-xs font-medium text-brand-600 hover:underline dark:text-brand-400"
          >
            Barcha fanlar →
          </Link>
        </div>

        {!group || group.teacherAssignments.length === 0 ? (
          <Card className="p-8 text-center text-sm text-slate-500">
            Hozircha guruhingizga biriktirilgan fan chat xonalari yo‘q.
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {group.teacherAssignments.map((ta) => (
              <Card
                key={ta.id}
                className="flex flex-col justify-between p-5 transition-all hover:shadow-card"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <Badge variant="blue">{ta.subject.code || "FAN"}</Badge>
                    {ta.chatRoom?.lastMessageAt && (
                      <span className="text-[11px] text-slate-400">
                        {formatTimeUz(ta.chatRoom.lastMessageAt)}
                      </span>
                    )}
                  </div>
                  <h4 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
                    {ta.chatRoom?.name || `${group.name} | ${ta.subject.name}`}
                  </h4>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    O‘qituvchi: {ta.teacher.user.fullName}
                  </p>
                </div>

                {ta.chatRoom && (
                  <Link href={`/student/chats/${ta.chatRoom.id}`} className="mt-4 block">
                    <Button variant="secondary" className="w-full justify-between">
                      <span>Chatga kirish</span>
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
