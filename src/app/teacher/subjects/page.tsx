"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, MessageSquare } from "lucide-react";
import { Badge, Button, Card } from "../../../components/ui/Primitives";

interface Assignment {
  id: string;
  subject: { id: string; name: string; code: string | null; description: string | null };
  group: { id: string; name: string };
  chatRoom: { id: string; name: string; _count: { messages: number } } | null;
}

export default function TeacherSubjectsPage() {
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
      <h2 className="text-lg font-bold text-slate-900 dark:text-white">Mening fanlarim</h2>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {assignments.map((a) => (
          <Card key={a.id} className="p-5 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center justify-between">
                <Badge variant="blue">{a.subject.code || "FAN"}</Badge>
                <Badge variant="slate">{a.group.name}</Badge>
              </div>
              <div className="mt-3 flex items-center gap-2.5">
                <BookOpen className="h-5 w-5 text-brand-600 shrink-0" />
                <h3 className="font-bold text-slate-900 dark:text-white">{a.subject.name}</h3>
              </div>
              {a.subject.description && (
                <p className="mt-2 text-xs text-slate-500">{a.subject.description}</p>
              )}
            </div>
            {a.chatRoom && (
              <Link href={`/teacher/chats/${a.chatRoom.id}`}>
                <Button variant="outline" className="w-full">
                  <MessageSquare className="h-4 w-4" />
                  Chatga o‘tish ({a.chatRoom._count.messages})
                </Button>
              </Link>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
