import type { Locale } from "./config";

/**
 * UI chrome strings only. Domain vocabulary (statuses, severities, nav labels)
 * lives in src/lib/constants/* as `labelAr` / `labelEn` pairs.
 *
 * Keep keys flat and namespaced with `.`. When this grows, migrate to
 * next-intl message catalogues without changing call sites (see useI18n).
 */
const ar = {
  "action.copy": "نسخ",
  "action.copied": "تم النسخ",
  "action.search": "بحث",
  "action.filter": "تصفية",
  "action.export": "تصدير",
  "action.clearFilters": "مسح عوامل التصفية",
  "action.viewAll": "عرض الكل",
  "action.retry": "إعادة المحاولة",
  "action.expand": "توسيع",
  "action.collapse": "طي",
  "action.openInspector": "فتح لوحة الفحص",

  "state.loading": "جارٍ التحميل…",
  "state.empty": "لا توجد بيانات",
  "state.emptyHint": "عدّل عوامل التصفية أو أعد المحاولة لاحقاً.",
  "state.error": "تعذّر تحميل البيانات",

  "table.of": "من",
  "table.rowsPerPage": "صفوف لكل صفحة",
  "table.page": "صفحة",
  "table.results": "نتيجة",
  "table.noResults": "لا توجد نتائج مطابقة",

  "risk.title": "درجة مخاطر الاحتيال",
  "risk.outOf": "من ١٠٠",
  "risk.contributingFactors": "العوامل المساهمة",
  "risk.baseline": "الأساس النموذجي",
  "risk.model": "إصدار النموذج",
  "risk.computedAt": "احتُسبت في",
  "risk.noFactors": "لا توجد عوامل مساهمة مسجّلة",

  "sim.badge": "محاكاة",
  "sim.disclaimer":
    "هذه نتيجة محاكاة من مختبر السيناريوهات ولا تمثّل استنتاجاً تحقيقياً.",

  "custody.title": "سلسلة الحيازة",
  "custody.integrity": "حالة السلامة",
  "custody.checkpointHash": "بصمة نقطة التحقق",

  "timeline.inspector": "تفاصيل الحدث",
  "timeline.fields": "الحقول",
  "timeline.linked": "عناصر مرتبطة",
  "timeline.flagged": "مُعلَّم",
  "timeline.addComment": "إضافة تعليق",

  "nav.appName": "ForensiDrive",
  "nav.appTagline": "منصة التحقيق الجنائي للمركبات وكشف احتيال التأمين",
  "nav.caseContext": "سياق القضية",
  "nav.noCaseSelected": "لم يتم اختيار قضية",
  "nav.toggleSidebar": "تبديل الشريط الجانبي",
  "nav.toggleTheme": "تبديل السمة",
  "nav.notifications": "الإشعارات",
  "nav.account": "الحساب",
  "nav.globalSearch": "بحث في المطالبات والقضايا والأدلة…",
} as const;

type MessageKey = keyof typeof ar;

const en: Record<MessageKey, string> = {
  "action.copy": "Copy",
  "action.copied": "Copied",
  "action.search": "Search",
  "action.filter": "Filter",
  "action.export": "Export",
  "action.clearFilters": "Clear filters",
  "action.viewAll": "View all",
  "action.retry": "Retry",
  "action.expand": "Expand",
  "action.collapse": "Collapse",
  "action.openInspector": "Open inspector",

  "state.loading": "Loading…",
  "state.empty": "No data",
  "state.emptyHint": "Adjust the filters or try again later.",
  "state.error": "Failed to load data",

  "table.of": "of",
  "table.rowsPerPage": "Rows per page",
  "table.page": "Page",
  "table.results": "results",
  "table.noResults": "No matching results",

  "risk.title": "Fraud risk score",
  "risk.outOf": "out of 100",
  "risk.contributingFactors": "Contributing factors",
  "risk.baseline": "Model baseline",
  "risk.model": "Model version",
  "risk.computedAt": "Computed at",
  "risk.noFactors": "No contributing factors recorded",

  "sim.badge": "Simulation",
  "sim.disclaimer":
    "This is a Scenario Lab simulation and is not an investigative conclusion.",

  "custody.title": "Chain of custody",
  "custody.integrity": "Integrity status",
  "custody.checkpointHash": "Checkpoint hash",

  "timeline.inspector": "Event details",
  "timeline.fields": "Fields",
  "timeline.linked": "Linked items",
  "timeline.flagged": "Flagged",
  "timeline.addComment": "Add comment",

  "nav.appName": "ForensiDrive",
  "nav.appTagline": "Vehicle forensic investigation & insurance-fraud platform",
  "nav.caseContext": "Case context",
  "nav.noCaseSelected": "No case selected",
  "nav.toggleSidebar": "Toggle sidebar",
  "nav.toggleTheme": "Toggle theme",
  "nav.notifications": "Notifications",
  "nav.account": "Account",
  "nav.globalSearch": "Search claims, cases, evidence…",
};

export const DICTIONARIES: Record<Locale, Record<MessageKey, string>> = { ar, en };
export type { MessageKey };
