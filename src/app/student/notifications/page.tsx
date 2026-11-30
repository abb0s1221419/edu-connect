"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { Button, Card, EmptyState } from "../../../components/ui/Primitives";
import { formatDateTimeUz } from "../../../lib/utils";

interface Notif {
  id: string;
  title: string;
  body: string;
  linkUrl: string | null;
  isRead: boolean;
  createdAt: string;
}

export default function StudentNotificationsPage() {
  const [items, setItems] = useState<Notif[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const res = await fetch("/api/notifications", { cache: "no-store" });
    if (res.ok) {
      const d = await res.json();
      setItems(d.notifications || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const markAll = async () => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  if (loading) return <div className="py-12 text-center text-sm text-slate-400">Yuklanmoqda...</div>;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Bildirishnomalar</h2>
        {items.some((i) => !i.isRead) && (
          <Button variant="outline" size="sm" onClick={markAll}>
            <CheckCheck className="h-4 w-4" /> Barchasini o‘qilgan deb belgilash
          </Button>
        )}
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="Bildirishnomalar yo‘q"
          description="Yangi xabarlar va chat yangiliklari shu yerda ko‘rinadi."
        />
      ) : (
        <div className="space-y-2.5">
          {items.map((n) => (
            <Card
              key={n.id}
              className={`p-4 transition-colors ${
                !n.isRead ? "border-brand-300 bg-brand-50/40 dark:bg-brand-950/20" : ""
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                    {n.title}
                  </h4>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{n.body}</p>
                  <span className="mt-2 block text-xs text-slate-400">
                    {formatDateTimeUz(n.createdAt)}
                  </span>
                </div>
                {n.linkUrl && (
                  <Link href={n.linkUrl}>
                    <Button variant="secondary" size="sm">
                      Ochish
                    </Button>
                  </Link>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
