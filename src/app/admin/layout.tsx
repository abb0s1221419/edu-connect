import React from "react";
import { redirect } from "next/navigation";
import { getCurrentUser, getDashboardPathForRole } from "../../lib/auth";
import { AppShell, type NavItem } from "../../components/AppShell";

export const dynamic = "force-dynamic";

const ADMIN_NAV: NavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "dashboard" },
  { label: "Talabalar", href: "/admin/students", icon: "students" },
  { label: "O‘qituvchilar", href: "/admin/teachers", icon: "teachers" },
  { label: "Ta'lim muassasalari", href: "/admin/institutions", icon: "institutions" },
  { label: "Fakultetlar", href: "/admin/faculties", icon: "faculties" },
  { label: "Yo‘nalishlar", href: "/admin/departments", icon: "departments" },
  { label: "Kurslar", href: "/admin/courses", icon: "courses" },
  { label: "Guruhlar", href: "/admin/groups", icon: "groups" },
  { label: "Fanlar", href: "/admin/subjects", icon: "subjects" },
  { label: "Chat xonalari", href: "/admin/chats", icon: "chats" },
  { label: "Login va parollar", href: "/admin/credentials", icon: "credentials" },
  { label: "Hisobotlar", href: "/admin/reports", icon: "reports" },
  { label: "Sozlamalar", href: "/admin/settings", icon: "settings" },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "ADMIN") redirect(getDashboardPathForRole(user.role));

  return (
    <AppShell user={user} navItems={ADMIN_NAV} title="Super Admin Boshqaruv Paneli">
      {children}
    </AppShell>
  );
}
