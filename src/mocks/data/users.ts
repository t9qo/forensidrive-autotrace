import type { User, UserRef } from "@/domain";
import { isoMinus } from "../lib";

export const MOCK_USERS: User[] = [
  {
    id: "usr-101",
    name: "نورة العتيبي",
    role: "supervisor",
    team: "وحدة مكافحة الاحتيال",
    email: "n.alotaibi@forensidrive.sa",
    active: true,
    lastActiveAt: isoMinus({ minutes: 12 }),
  },
  {
    id: "usr-102",
    name: "خالد الشمري",
    role: "investigator",
    team: "وحدة مكافحة الاحتيال",
    email: "k.alshamri@forensidrive.sa",
    active: true,
    lastActiveAt: isoMinus({ minutes: 3 }),
  },
  {
    id: "usr-103",
    name: "ريم القحطاني",
    role: "investigator",
    team: "التحقيقات الميدانية",
    email: "r.alqahtani@forensidrive.sa",
    active: true,
    lastActiveAt: isoMinus({ hours: 1 }),
  },
  {
    id: "usr-104",
    name: "سلطان الدوسري",
    role: "analyst",
    team: "تحليلات الأدلة الرقمية",
    email: "s.aldosari@forensidrive.sa",
    active: true,
    lastActiveAt: isoMinus({ hours: 2 }),
  },
  {
    id: "usr-105",
    name: "هاجر المطيري",
    role: "soc_analyst",
    team: "مركز العمليات الأمنية",
    email: "h.almutairi@forensidrive.sa",
    active: true,
    lastActiveAt: isoMinus({ minutes: 27 }),
  },
  {
    id: "usr-106",
    name: "فيصل الحربي",
    role: "auditor",
    team: "المراجعة والامتثال",
    email: "f.alharbi@forensidrive.sa",
    active: true,
    lastActiveAt: isoMinus({ days: 1 }),
  },
];

export function userRef(id: string): UserRef {
  const u = MOCK_USERS.find((x) => x.id === id) ?? MOCK_USERS[0]!;
  return { id: u.id, name: u.name, role: u.role, team: u.team, avatarUrl: u.avatarUrl };
}

export const CURRENT_USER = MOCK_USERS[1]!; // خالد الشمري — investigator
