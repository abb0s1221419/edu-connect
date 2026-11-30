import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Super Admin",
  TEACHER: "O‘qituvchi",
  STUDENT: "Talaba",
};

export const INSTITUTION_TYPE_LABELS: Record<string, string> = {
  UNIVERSITY: "Universitet",
  SCHOOL: "Maktab",
  COLLEGE: "Kollej",
  LYCEUM: "Litsey",
};

export function formatTimeUz(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleTimeString("uz-UZ", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export function formatDateUz(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("uz-UZ", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTimeUz(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return `${formatDateUz(d)}, ${formatTimeUz(d)}`;
}

export function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}
