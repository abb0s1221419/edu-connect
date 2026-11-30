"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, Link2, MessageSquare, Plus, Sparkles, Trash2 } from "lucide-react";
import { Badge, Button, Card, Input, Modal, Select, Textarea } from "../../../components/ui/Primitives";

interface SubjectItem {
  id: string;
  name: string;
  code: string | null;
  description: string | null;
  institution: { id: string; name: string } | null;
  _count: { chatRooms: number; teacherAssignments: number };
}

interface AssignmentItem {
  id: string;
  teacher: { id: string; user: { fullName: string } };
  subject: { id: string; name: string };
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
    _count: { studentAssignments: number };
  };
  chatRoom: { id: string; name: string; _count: { members: number; messages: number } } | null;
}

interface GroupOpt {
  id: string;
  name: string;
  course: {
    name: string;
    department: {
      name: string;
      faculty: { name: string; institution: { id: string; name: string } };
    };
  };
}

interface TeacherOpt {
  id: string;
  user: { fullName: string };
  specialization: string | null;
}

export default function AdminSubjectsPage() {
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [assignments, setAssignments] = useState<AssignmentItem[]>([]);
  const [groups, setGroups] = useState<GroupOpt[]>([]);
  const [teachers, setTeachers] = useState<TeacherOpt[]>([]);
  const [institutions, setInstitutions] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);

  // Add Subject Modal
  const [subModalOpen, setSubModalOpen] = useState(false);
  const [subName, setSubName] = useState("");
  const [subCode, setSubCode] = useState("");
  const [subDesc, setSubDesc] = useState("");
  const [subInstId, setSubInstId] = useState("");

  // Auto-Chat Assignment Modal
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [selGroupId, setSelGroupId] = useState("");
  const [selSubjectId, setSelSubjectId] = useState("");
  const [selTeacherId, setSelTeacherId] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const [strRes, assRes, tchRes] = await Promise.all([
      fetch("/api/admin/structure", { cache: "no-store" }),
      fetch("/api/admin/assignments?limit=100", { cache: "no-store" }),
      fetch("/api/admin/teachers?all=true", { cache: "no-store" }),
    ]);

    if (strRes.ok) {
      const s = await strRes.json();
      setSubjects(s.subjects || []);
      setGroups(s.groups || []);
      setInstitutions(s.institutions || []);
    }
    if (assRes.ok) setAssignments((await assRes.json()).assignments || []);
    if (tchRes.ok) setTeachers((await tchRes.json()).teachers || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/structure", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entity: "subject",
          data: {
            name: subName,
            code: subCode,
            description: subDesc,
            institutionId: subInstId || null,
          },
        }),
      });
      if (res.ok) {
        setSubModalOpen(false);
        setSubName("");
        setSubCode("");
        setSubDesc("");
        load();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSubject = async (id: string, name: string) => {
    if (!confirm(`«${name}» fanini o‘chirmoqchimisiz?`)) return;
    await fetch(`/api/admin/structure?entity=subject&id=${id}`, { method: "DELETE" });
    load();
  };

  const handleAssignAutoChat = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/assignments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          groupId: selGroupId,
          subjectId: selSubjectId,
          teacherId: selTeacherId,
        }),
      });
      if (res.ok) {
        setAssignModalOpen(false);
        load();
      } else {
        const d = await res.json();
        alert(d.error || "Xatolik");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleReassignTeacher = async (assignmentId: string, newTeacherId: string) => {
    await fetch("/api/admin/assignments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: assignmentId, teacherId: newTeacherId }),
    });
    load();
  };

  const handleDeleteAssignment = async (id: string) => {
    if (!confirm("Biriktirishni bekor qilib, chatni arxivlamoqchimisiz?")) return;
    await fetch(`/api/admin/assignments?id=${id}`, { method: "DELETE" });
    load();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Fanlar va Avtomatik Chat Yaratish
          </h2>
          <p className="text-xs text-slate-500">
            Guruh, fan va o‘qituvchini biriktirganingizda tizim avtomatik chat xonasi yaratadi
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={() => {
              setSubInstId(institutions[0]?.id || "");
              setSubModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> Yangi fan qo‘shish
          </Button>
          <Button
            onClick={() => {
              setSelGroupId(groups[0]?.id || "");
              setSelSubjectId(subjects[0]?.id || "");
              setSelTeacherId(teachers[0]?.id || "");
              setAssignModalOpen(true);
            }}
          >
            <Sparkles className="h-4 w-4" /> Guruh + Fan biriktirish (Avto-Chat)
          </Button>
        </div>
      </div>

      {/* Section 1: Subjects Grid */}
      <Card className="p-5">
        <h3 className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-500">
          <BookOpen className="h-4 w-4 text-brand-600" /> Barcha fanlar ({subjects.length})
        </h3>
        {loading ? (
          <p className="py-6 text-center text-sm text-slate-400">Yuklanmoqda...</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {subjects.map((s) => (
              <div
                key={s.id}
                className="flex items-start justify-between rounded-xl border border-slate-200/80 p-3.5 dark:border-slate-800"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {s.name}
                    </span>
                    {s.code && <Badge variant="slate">{s.code}</Badge>}
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {s._count.chatRooms} ta chat xonasi
                  </p>
                </div>
                <button
                  onClick={() => handleDeleteSubject(s.id, s.name)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Section 2: Teacher Assignments & Auto-Generated Chat Rooms */}
      <Card className="p-5">
        <h3 className="mb-4 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-500">
          <Link2 className="h-4 w-4 text-brand-600" /> Avtomatik yaratilgan chat xonalari (
          {assignments.length})
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs text-slate-500 dark:border-slate-800">
                <th className="py-3 pr-4">Chat xonasi</th>
                <th className="py-3 pr-4">Ta&apos;lim tuzilmasi</th>
                <th className="py-3 pr-4">Biriktirilgan o‘qituvchi</th>
                <th className="py-3 pr-4">A&apos;zolar</th>
                <th className="py-3 text-right">Amallar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {assignments.map((a) => (
                <tr key={a.id}>
                  <td className="py-3 pr-4">
                    <div className="font-semibold text-slate-900 dark:text-white">
                      {a.chatRoom?.name || `${a.group.name} | ${a.subject.name}`}
                    </div>
                    <div className="text-xs text-slate-400">
                      Fan: {a.subject.name} • {a.chatRoom?._count.messages ?? 0} xabar
                    </div>
                  </td>
                  <td className="py-3 pr-4 text-xs text-slate-500">
                    <div>{a.group.course.department.faculty.institution.name}</div>
                    <div>
                      {a.group.course.department.name} • {a.group.course.name} •{" "}
                      <span className="font-semibold text-brand-600">{a.group.name}</span>
                    </div>
                  </td>
                  <td className="py-3 pr-4">
                    <Select
                      value={a.teacher.id}
                      onChange={(e) => handleReassignTeacher(a.id, e.target.value)}
                      className="h-8 w-48 text-xs"
                    >
                      {teachers.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.user.fullName}
                        </option>
                      ))}
                    </Select>
                  </td>
                  <td className="py-3 pr-4">
                    <Badge variant="green">
                      {a.chatRoom?._count.members ?? a.group._count.studentAssignments} a&apos;zo
                    </Badge>
                  </td>
                  <td className="py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      {a.chatRoom && (
                        <Link href={`/admin/chats/${a.chatRoom.id}`}>
                          <Button variant="secondary" size="sm">
                            <MessageSquare className="h-3.5 w-3.5" /> Ochish
                          </Button>
                        </Link>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-rose-600 hover:bg-rose-50"
                        onClick={() => handleDeleteAssignment(a.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Modal: Create Subject */}
      <Modal
        open={subModalOpen}
        onClose={() => setSubModalOpen(false)}
        title="Yangi fan qo‘shish"
      >
        <form onSubmit={handleCreateSubject} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-medium">Fan nomi *</label>
            <Input
              value={subName}
              onChange={(e) => setSubName(e.target.value)}
              placeholder="Masalan: Sun'iy intellekt"
              required
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium">Fan kodi</label>
            <Input
              value={subCode}
              onChange={(e) => setSubCode(e.target.value)}
              placeholder="AI-301"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium">Muassasa</label>
            <Select value={subInstId} onChange={(e) => setSubInstId(e.target.value)}>
              <option value="">Umumiy</option>
              {institutions.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium">Tavsif</label>
            <Textarea
              rows={2}
              value={subDesc}
              onChange={(e) => setSubDesc(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setSubModalOpen(false)}>
              Bekor qilish
            </Button>
            <Button type="submit" disabled={saving}>
              Saqlash
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Assign Group + Subject + Teacher -> Auto Chat */}
      <Modal
        open={assignModalOpen}
        onClose={() => setAssignModalOpen(false)}
        title="Avtomatik Chat Xonasi Yaratish"
        subtitle="Guruh, fan va o‘qituvchini tanlang — chat xonasi va a'zolar avtomatik yaratiladi"
      >
        <form onSubmit={handleAssignAutoChat} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-medium">Guruh (Tuzilma bilan) *</label>
            <Select value={selGroupId} onChange={(e) => setSelGroupId(e.target.value)} required>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name} — {g.course.name} ({g.course.department.name})
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium">Fan *</label>
            <Select value={selSubjectId} onChange={(e) => setSelSubjectId(e.target.value)} required>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} {s.code ? `(${s.code})` : ""}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium">O‘qituvchi *</label>
            <Select value={selTeacherId} onChange={(e) => setSelTeacherId(e.target.value)} required>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.user.fullName} {t.specialization ? `— ${t.specialization}` : ""}
                </option>
              ))}
            </Select>
          </div>

          <div className="rounded-xl bg-brand-50 p-3 text-xs text-brand-700 dark:bg-brand-950/40 dark:text-brand-300">
            Natijada: <strong>Guruh | Fan</strong> nomli alohida chat xonasi ochiladi va shu
            guruhning barcha talabalari hamda o‘qituvchi chatga qo‘shiladi.
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setAssignModalOpen(false)}>
              Bekor qilish
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Yaratilmoqda..." : "Biriktirish va Chat Yaratish"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
