"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Edit3, Plus, Search, Trash2 } from "lucide-react";
import { Badge, Button, Card, Input, Modal, Select } from "@/components/ui/Primitives";
import { INSTITUTION_TYPE_LABELS } from "@/lib/utils";

export type StructureEntity =
  | "institution"
  | "faculty"
  | "department"
  | "course"
  | "group";

interface StructurePayload {
  institutions: { id: string; name: string; type: string; shortName: string | null; address: string | null; _count: { faculties: number } }[];
  faculties: { id: string; name: string; code: string | null; institutionId: string; institution: { name: string }; _count: { departments: number } }[];
  departments: { id: string; name: string; code: string | null; facultyId: string; faculty: { name: string; institution: { name: string } }; _count: { courses: number } }[];
  courses: { id: string; name: string; level: number; departmentId: string; department: { name: string; faculty: { name: string; institution: { name: string } } }; _count: { groups: number } }[];
  groups: { id: string; name: string; academicYear: string | null; courseId: string; course: { name: string; department: { name: string; faculty: { name: string; institution: { name: string } } } }; _count: { studentAssignments: number; chatRooms: number } }[];
}

const ENTITY_META: Record<
  StructureEntity,
  { title: string; subtitle: string; addLabel: string }
> = {
  institution: {
    title: "Ta'lim muassasalari",
    subtitle: "Universitet, maktab, kollej va litseylar ro‘yxati",
    addLabel: "Muassasa qo‘shish",
  },
  faculty: {
    title: "Fakultetlar",
    subtitle: "Ta'lim muassasalariga tegishli fakultet va bo‘limlar",
    addLabel: "Fakultet qo‘shish",
  },
  department: {
    title: "Yo‘nalishlar",
    subtitle: "Mutaxassislik va ta'lim yo‘nalishlari",
    addLabel: "Yo‘nalish qo‘shish",
  },
  course: {
    title: "Kurslar",
    subtitle: "Kurslar yoki sinflar bosqichlari",
    addLabel: "Kurs qo‘shish",
  },
  group: {
    title: "Guruhlar",
    subtitle: "Talabalar guruhlari va o‘quv yillari",
    addLabel: "Guruh qo‘shish",
  },
};

export function AdminStructureManager({ entity }: { entity: StructureEntity }) {
  const [data, setData] = useState<StructurePayload | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [codeOrShort, setCodeOrShort] = useState("");
  const [instType, setInstType] = useState("UNIVERSITY");
  const [address, setAddress] = useState("");
  const [parentId, setParentId] = useState("");
  const [level, setLevel] = useState("1");
  const [academicYear, setAcademicYear] = useState("2026-2027");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/admin/structure", { cache: "no-store" });
    if (res.ok) setData(await res.json());
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const meta = ENTITY_META[entity];

  const openCreate = () => {
    setEditId(null);
    setName("");
    setCodeOrShort("");
    setInstType("UNIVERSITY");
    setAddress("");
    setLevel("1");
    setAcademicYear("2026-2027");
    if (entity === "faculty") setParentId(data?.institutions[0]?.id || "");
    else if (entity === "department") setParentId(data?.faculties[0]?.id || "");
    else if (entity === "course") setParentId(data?.departments[0]?.id || "");
    else if (entity === "group") setParentId(data?.courses[0]?.id || "");
    else setParentId("");
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: Record<string, unknown> = { name };
      if (entity === "institution") {
        payload.type = instType;
        payload.shortName = codeOrShort;
        payload.address = address;
      } else if (entity === "faculty") {
        payload.institutionId = parentId;
        payload.code = codeOrShort;
      } else if (entity === "department") {
        payload.facultyId = parentId;
        payload.code = codeOrShort;
      } else if (entity === "course") {
        payload.departmentId = parentId;
        payload.level = Number(level) || 1;
      } else if (entity === "group") {
        payload.courseId = parentId;
        payload.academicYear = academicYear;
      }

      const res = await fetch("/api/admin/structure", {
        method: editId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          editId ? { entity, id: editId, data: payload } : { entity, data: payload }
        ),
      });

      if (res.ok) {
        setModalOpen(false);
        load();
      } else {
        const err = await res.json();
        alert(err.error || "Xatolik");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, label: string) => {
    if (!confirm(`«${label}» ni o‘chirmoqchimisiz? Bog‘liq yozuvlar ham o‘chiriladi.`)) return;
    await fetch(`/api/admin/structure?entity=${entity}&id=${id}`, { method: "DELETE" });
    load();
  };

  const rows = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    if (entity === "institution") {
      return data.institutions.filter((i) => !q || i.name.toLowerCase().includes(q));
    }
    if (entity === "faculty") {
      return data.faculties.filter((f) => !q || f.name.toLowerCase().includes(q));
    }
    if (entity === "department") {
      return data.departments.filter((d) => !q || d.name.toLowerCase().includes(q));
    }
    if (entity === "course") {
      return data.courses.filter((c) => !q || c.name.toLowerCase().includes(q));
    }
    return data.groups.filter((g) => !q || g.name.toLowerCase().includes(q));
  }, [data, entity, search]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">{meta.title}</h2>
          <p className="text-xs text-slate-500">{meta.subtitle}</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" /> {meta.addLabel}
        </Button>
      </div>

      <Card className="p-4">
        <div className="relative mb-4 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Qidirish..."
            className="pl-9"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs text-slate-500 dark:border-slate-800">
                <th className="py-3 pr-4">Nomi</th>
                <th className="py-3 pr-4">Tuzilma / Ma&apos;lumot</th>
                <th className="py-3 pr-4">Bog‘liq soni</th>
                <th className="py-3 text-right">Amallar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-slate-400">
                    Yuklanmoqda...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-slate-400">
                    Ma&apos;lumotlar topilmadi
                  </td>
                </tr>
              ) : (
                rows.map((row: Record<string, any>) => (
                  <tr key={row.id}>
                    <td className="py-3 pr-4 font-semibold text-slate-900 dark:text-white">
                      {row.name}
                      {row.shortName && (
                        <span className="ml-2 text-xs font-normal text-slate-400">
                          ({row.shortName})
                        </span>
                      )}
                      {row.code && (
                        <span className="ml-2 text-xs font-mono text-slate-400">
                          [{row.code}]
                        </span>
                      )}
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-500">
                      {entity === "institution" && (
                        <Badge variant="blue">
                          {INSTITUTION_TYPE_LABELS[row.type] || row.type}
                        </Badge>
                      )}
                      {entity === "faculty" && row.institution?.name}
                      {entity === "department" &&
                        `${row.faculty?.institution?.name} → ${row.faculty?.name}`}
                      {entity === "course" &&
                        `${row.department?.faculty?.institution?.name} → ${row.department?.name}`}
                      {entity === "group" &&
                        `${row.course?.department?.faculty?.institution?.name} → ${row.course?.department?.name} → ${row.course?.name}`}
                    </td>
                    <td className="py-3 pr-4">
                      {entity === "institution" && (
                        <Badge variant="slate">{row._count.faculties} fakultet</Badge>
                      )}
                      {entity === "faculty" && (
                        <Badge variant="slate">{row._count.departments} yo‘nalish</Badge>
                      )}
                      {entity === "department" && (
                        <Badge variant="slate">{row._count.courses} kurs</Badge>
                      )}
                      {entity === "course" && (
                        <Badge variant="slate">{row._count.groups} guruh</Badge>
                      )}
                      {entity === "group" && (
                        <div className="flex gap-1.5">
                          <Badge variant="green">
                            {row._count.studentAssignments} talaba
                          </Badge>
                          <Badge variant="blue">{row._count.chatRooms} chat</Badge>
                        </div>
                      )}
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setEditId(row.id);
                            setName(row.name);
                            setCodeOrShort(row.shortName || row.code || "");
                            setInstType(row.type || "UNIVERSITY");
                            setAddress(row.address || "");
                            setLevel(String(row.level || 1));
                            setAcademicYear(row.academicYear || "2026-2027");
                            setParentId(
                              row.institutionId ||
                                row.facultyId ||
                                row.departmentId ||
                                row.courseId ||
                                ""
                            );
                            setModalOpen(true);
                          }}
                        >
                          <Edit3 className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-rose-600 hover:bg-rose-50"
                          onClick={() => handleDelete(row.id, row.name)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editId ? "Tahrirlash" : meta.addLabel}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-medium">Nomi *</label>
            <Input value={name} onChange={(e) => setName(e.target.value)} required />
          </div>

          {entity === "institution" && (
            <>
              <div className="space-y-1">
                <label className="text-xs font-medium">Muassasa turi</label>
                <Select value={instType} onChange={(e) => setInstType(e.target.value)}>
                  <option value="UNIVERSITY">Universitet</option>
                  <option value="SCHOOL">Maktab</option>
                  <option value="COLLEGE">Kollej</option>
                  <option value="LYCEUM">Litsey</option>
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Qisqa nomi (masalan: TATU)</label>
                <Input value={codeOrShort} onChange={(e) => setCodeOrShort(e.target.value)} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Manzil</label>
                <Input value={address} onChange={(e) => setAddress(e.target.value)} />
              </div>
            </>
          )}

          {entity === "faculty" && (
            <>
              <div className="space-y-1">
                <label className="text-xs font-medium">Ta&apos;lim muassasasi *</label>
                <Select value={parentId} onChange={(e) => setParentId(e.target.value)} required>
                  {data?.institutions.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Fakultet kodi</label>
                <Input value={codeOrShort} onChange={(e) => setCodeOrShort(e.target.value)} />
              </div>
            </>
          )}

          {entity === "department" && (
            <>
              <div className="space-y-1">
                <label className="text-xs font-medium">Fakultet *</label>
                <Select value={parentId} onChange={(e) => setParentId(e.target.value)} required>
                  {data?.faculties.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.institution.name} — {f.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Yo‘nalish kodi</label>
                <Input value={codeOrShort} onChange={(e) => setCodeOrShort(e.target.value)} />
              </div>
            </>
          )}

          {entity === "course" && (
            <>
              <div className="space-y-1">
                <label className="text-xs font-medium">Yo‘nalish *</label>
                <Select value={parentId} onChange={(e) => setParentId(e.target.value)} required>
                  {data?.departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.faculty.name} — {d.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Bosqich raqami</label>
                <Input
                  type="number"
                  min={1}
                  max={12}
                  value={level}
                  onChange={(e) => setLevel(e.target.value)}
                />
              </div>
            </>
          )}

          {entity === "group" && (
            <>
              <div className="space-y-1">
                <label className="text-xs font-medium">Kurs *</label>
                <Select value={parentId} onChange={(e) => setParentId(e.target.value)} required>
                  {data?.courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.department.name} — {c.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">O‘quv yili</label>
                <Input
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  placeholder="2026-2027"
                />
              </div>
            </>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Bekor qilish
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saqlanmoqda..." : "Saqlash"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
