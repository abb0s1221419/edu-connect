import React from "react";
import { redirect } from "next/navigation";
import { getCurrentUser, getDashboardPathForRole } from "../../lib/auth";
import { AppShell, type NavItem } from "../../components/AppShell";

export const dynamic = "force-dynamic";

const STUDENT_NAV: NavItem[] = [
  { label: "Bosh sahifa", href: "/student", icon: "home" },
  { label: "Mening guruhim", href: "/student/group", icon: "groups" },
  { label: "Mening fanlarim", href: "/student/subjects", icon: "subjects" },
  { label: "Chatlar", href: "/student/chats", icon: "chats" },
  { label: "Bildirishnomalar", href: "/student/notifications", icon: "notifications" },
  { label: "Profil", href: "/student/profile", icon: "profile" },
  { label: "Sozlamalar", href: "/student/settings", icon: "settings" },
];

export default async function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "STUDENT") redirect(getDashboardPathForRole(user.role));

  return (
    <AppShell user={user} navItems={STUDENT_NAV} title="Talaba Kabineti">
      {children}
    </AppShell>
  );
}
