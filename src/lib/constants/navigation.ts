import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  Car,
  CarFront,
  FileText,
  Search,
  ShieldAlert,
  FolderLock,
  FlaskConical,
  FileBarChart,
  MessageSquareText,
  Users,
  Settings,
} from "lucide-react";

export interface NavItem {
  key: string;
  href: string;
  labelAr: string;
  labelEn: string;
  icon: LucideIcon;
  /** Optional live-count badge key, resolved from a counts endpoint. */
  badgeKey?: "openInvestigations" | "criticalAlerts" | "claimsForReview";
}

export interface NavSection {
  key: string;
  labelAr: string;
  labelEn: string;
  items: NavItem[];
}

/**
 * Main navigation. Grouped the way an investigation team works: the case load
 * first, the intelligence sources second, the tooling third, administration last.
 */
export const NAV_SECTIONS: NavSection[] = [
  {
    key: "operations",
    labelAr: "العمليات",
    labelEn: "Operations",
    items: [
      {
        key: "dashboard",
        href: "/dashboard",
        labelAr: "لوحة التحكم",
        labelEn: "Dashboard",
        icon: LayoutDashboard,
      },
      {
        key: "claims",
        href: "/claims",
        labelAr: "مطالبات التأمين",
        labelEn: "Insurance Claims",
        icon: FileText,
        badgeKey: "claimsForReview",
      },
      {
        key: "investigations",
        href: "/investigations",
        labelAr: "التحقيقات",
        labelEn: "Investigations",
        icon: Search,
        badgeKey: "openInvestigations",
      },
    ],
  },
  {
    key: "intelligence",
    labelAr: "مصادر المعلومات",
    labelEn: "Intelligence",
    items: [
      {
        key: "vehicles",
        href: "/vehicles",
        labelAr: "المركبات",
        labelEn: "Vehicles",
        icon: Car,
      },
      {
        key: "accidents",
        href: "/accidents",
        labelAr: "الحوادث",
        labelEn: "Accidents",
        icon: CarFront,
      },
      {
        key: "alerts",
        href: "/alerts",
        labelAr: "تنبيهات Wazuh",
        labelEn: "Wazuh Alerts",
        icon: ShieldAlert,
        badgeKey: "criticalAlerts",
      },
      {
        key: "evidence",
        href: "/evidence",
        labelAr: "الأدلة الرقمية",
        labelEn: "Digital Evidence",
        icon: FolderLock,
      },
    ],
  },
  {
    key: "tooling",
    labelAr: "الأدوات",
    labelEn: "Tooling",
    items: [
      {
        key: "ai-assistant",
        href: "/ai-assistant",
        labelAr: "مساعد الذكاء الاصطناعي",
        labelEn: "AI Assistant",
        icon: MessageSquareText,
      },
      {
        key: "scenario-lab",
        href: "/scenario-lab",
        labelAr: "مختبر السيناريوهات",
        labelEn: "Scenario Lab",
        icon: FlaskConical,
      },
      {
        key: "reports",
        href: "/reports",
        labelAr: "التقارير",
        labelEn: "Reports",
        icon: FileBarChart,
      },
    ],
  },
  {
    key: "administration",
    labelAr: "الإدارة",
    labelEn: "Administration",
    items: [
      {
        key: "users",
        href: "/users",
        labelAr: "المستخدمون والصلاحيات",
        labelEn: "Users & Roles",
        icon: Users,
      },
      {
        key: "settings",
        href: "/settings",
        labelAr: "الإعدادات",
        labelEn: "Settings",
        icon: Settings,
      },
    ],
  },
];

export const NAV_ITEMS: NavItem[] = NAV_SECTIONS.flatMap((s) => s.items);

export function findNavItemByPath(pathname: string): NavItem | undefined {
  // Longest matching href wins (so /claims/CLM-1 resolves to "claims").
  return [...NAV_ITEMS]
    .sort((a, b) => b.href.length - a.href.length)
    .find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
}
