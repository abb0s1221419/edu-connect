import React from "react";
import { redirect } from "next/navigation";
import { getCurrentUser, getDashboardPathForRole } from "../../lib/auth";
import { AppShell, type NavItem } from "../../components/AppShell";

export const dynamic = "force-dynamic";

const TEACHER_NAV: NavItem[] = [
  { label: "Dashboard", href: "/teacher", icon: "dashboard" },
  { label: "Mening guruhlarim", href: "/teacher/groups", icon: "groups" },
  { label: "Mening fanlarim", href: "/teacher/subjects", icon: "subjects" },
  { label: "Chat xonalari", href: "/teacher/chats", icon: "chats" },
  { label: "Talabalar ro‘yxati", href: "/teacher/students", icon: "list" },
  { label: "Profil", href: "/teacher/profile", icon: "profile" },
  { label: "Sozlamalar", href: "/teacher/settings", icon: "settings" },
];

export default async function TeacherLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "TEACHER") redirect(getDashboardPathForRole(user.role));

  return (
    <AppShell user={user} navItems={TEACHER_NAV} title="O‘qituvchi Kabineti">
      {children}
    </AppShell>
  );
}
