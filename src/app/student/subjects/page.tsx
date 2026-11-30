"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, MessageSquare } from "lucide-react";
import { Avatar, Badge, Button, Card } from "../../../components/ui/Primitives";

interface SubjectRow {
  id: string;
  subject: { id: string; name: string; code: string | null; description: string | null };
  teacher: { user: { fullName: string; avatarUrl: string | null } };
  chatRoom: { id: string; name: string; _count: { messages: number; members: number } } | null;
}

export default function StudentSubjectsPage() {
  const [items, setItems] = useState<SubjectRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/student/overview", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setItems(d.groupAssignment?.group?.teacherAssignments || []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="py-12 text-center text-sm text-slate-400">Yuklanmoqda...</div>;

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-slate-900 dark:text-white">
        Mening fanlarim ({items.length})
      </h2>
      {items.length === 0 ? (
        <Card className="p-8 text-center text-sm text-slate-500">
          Guruhingizga biriktirilgan fanlar hozircha mavjud emas.
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((item) => (
            <Card key={item.id} className="p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950/60">
                      <BookOpen className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 dark:text-white">
                        {item.subject.name}
                      </h3>
                      {item.subject.code && (
                        <span className="text-xs text-slate-400">Kod: {item.subject.code}</span>
                      )}
                    </div>
                  </div>
                  <Badge variant="green">Faol</Badge>
                </div>

                {item.subject.description && (
                  <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                    {item.subject.description}
                  </p>
                )}

                <div className="mt-4 flex items-center gap-2.5 rounded-xl bg-slate-50 p-2.5 dark:bg-slate-800/50">
                  <Avatar name={item.teacher.user.fullName} src={item.teacher.user.avatarUrl} size="sm" />
                  <div>
                    <div className="text-xs font-semibold">{item.teacher.user.fullName}</div>
                    <div className="text-[11px] text-slate-400">Fan o‘qituvchisi</div>
                  </div>
                </div>
              </div>

              {item.chatRoom && (
                <Link href={`/student/chats/${item.chatRoom.id}`}>
                  <Button className="w-full">
                    <MessageSquare className="h-4 w-4" />
                    {item.chatRoom.name} chatiga kirish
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
