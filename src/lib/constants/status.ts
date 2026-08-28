import type {
  AlertStatus,
  CaseDisposition,
  CaseStatus,
  CaseTaskStatus,
  ClaimStatus,
  IntegrityStatus,
  Priority,
} from "@/domain";

/**
 * Central status vocabulary. Every status-like enum maps to an Arabic label
 * and a single semantic tone. Badge components read from here — no component
 * hard-codes a colour for a status.
 *
 * Tone → token family (see globals.css):
 *   success  green   — normal / verified / closed / approved
 *   warning  orange  — review / pending / medium
 *   danger   red     — high risk / rejected / escalated
 *   critical red+     — integrity failure / confirmed fraud / severe
 *   info     blue     — active / in-progress (interaction accent)
 *   muted    neutral  — inert / archived / not-applicable
 */
export type StatusTone =
  | "success"
  | "warning"
  | "danger"
  | "critical"
  | "info"
  | "muted";

export interface StatusMeta {
  labelAr: string;
  labelEn: string;
  tone: StatusTone;
}

export const CASE_STATUS_META: Record<CaseStatus, StatusMeta> = {
  new: { labelAr: "جديدة", labelEn: "New", tone: "info" },
  triage: { labelAr: "فرز أولي", labelEn: "Triage", tone: "info" },
  under_investigation: { labelAr: "قيد التحقيق", labelEn: "Under investigation", tone: "info" },
  waiting_review: { labelAr: "بانتظار المراجعة", labelEn: "Waiting review", tone: "warning" },
  escalated: { labelAr: "مُصعّدة", labelEn: "Escalated", tone: "danger" },
  closed: { labelAr: "مغلقة", labelEn: "Closed", tone: "success" },
};

/**
 * Valid investigation transitions — mirrors the backend state machine
 * (`assertInvestigationTransition`). Closing requires a disposition.
 */
export const CASE_TRANSITIONS: Record<CaseStatus, CaseStatus[]> = {
  new: ["triage", "closed"],
  triage: ["under_investigation", "escalated", "closed"],
  under_investigation: ["waiting_review", "escalated"],
  waiting_review: ["under_investigation", "escalated", "closed"],
  escalated: ["under_investigation", "waiting_review", "closed"],
  closed: [],
};

/** Wire ⇄ UI mapping for investigation status (backend uses SCREAMING_SNAKE). */
export const CASE_STATUS_TO_WIRE: Record<CaseStatus, string> = {
  new: "NEW",
  triage: "TRIAGE",
  under_investigation: "UNDER_INVESTIGATION",
  waiting_review: "WAITING_REVIEW",
  escalated: "ESCALATED",
  closed: "CLOSED",
};

export function caseStatusFromWire(value: string): CaseStatus {
  const found = (Object.keys(CASE_STATUS_TO_WIRE) as CaseStatus[]).find(
    (k) => CASE_STATUS_TO_WIRE[k] === value.toUpperCase(),
  );
  return found ?? "new";
}

export const CLAIM_STATUS_META: Record<ClaimStatus, StatusMeta> = {
  submitted: { labelAr: "مُقدَّمة", labelEn: "Submitted", tone: "muted" },
  under_review: { labelAr: "قيد المراجعة", labelEn: "Under review", tone: "warning" },
  investigating: { labelAr: "قيد التحقيق", labelEn: "Investigating", tone: "info" },
  approved: { labelAr: "معتمدة", labelEn: "Approved", tone: "success" },
  rejected: { labelAr: "مرفوضة", labelEn: "Rejected", tone: "danger" },
  paid: { labelAr: "مدفوعة", labelEn: "Paid", tone: "success" },
  withdrawn: { labelAr: "مسحوبة", labelEn: "Withdrawn", tone: "muted" },
};

export function claimStatusFromWire(value: string): ClaimStatus {
  const v = value.toLowerCase();
  return (Object.keys(CLAIM_STATUS_META) as ClaimStatus[]).includes(v as ClaimStatus)
    ? (v as ClaimStatus)
    : "submitted";
}

export const INTEGRITY_STATUS_META: Record<IntegrityStatus, StatusMeta> = {
  verified: { labelAr: "تم التحقق", labelEn: "Verified", tone: "success" },
  unverified: { labelAr: "غير مُتحقَّق", labelEn: "Unverified", tone: "warning" },
  failed: { labelAr: "فشل التحقق", labelEn: "Integrity failed", tone: "critical" },
  pending: { labelAr: "قيد الحساب", labelEn: "Pending", tone: "muted" },
};

export const ALERT_STATUS_META: Record<AlertStatus, StatusMeta> = {
  new: { labelAr: "جديد", labelEn: "New", tone: "info" },
  acknowledged: { labelAr: "تم الإقرار", labelEn: "Acknowledged", tone: "warning" },
  in_investigation: { labelAr: "قيد التحقيق", labelEn: "In investigation", tone: "info" },
  closed: { labelAr: "مغلق", labelEn: "Closed", tone: "success" },
  false_positive: { labelAr: "إنذار خاطئ", labelEn: "False positive", tone: "muted" },
};

export const PRIORITY_META: Record<Priority, StatusMeta> = {
  low: { labelAr: "منخفضة", labelEn: "Low", tone: "muted" },
  medium: { labelAr: "متوسطة", labelEn: "Medium", tone: "warning" },
  high: { labelAr: "عالية", labelEn: "High", tone: "danger" },
  critical: { labelAr: "حرِجة", labelEn: "Critical", tone: "critical" },
};

export const DISPOSITION_META: Record<CaseDisposition, StatusMeta> = {
  fraud_confirmed: { labelAr: "احتيال مؤكَّد", labelEn: "Fraud confirmed", tone: "critical" },
  fraud_suspected: { labelAr: "اشتباه احتيال", labelEn: "Fraud suspected", tone: "danger" },
  no_fraud: { labelAr: "لا يوجد احتيال", labelEn: "No fraud", tone: "success" },
  inconclusive: { labelAr: "غير حاسمة", labelEn: "Inconclusive", tone: "muted" },
};

export const TASK_STATUS_META: Record<CaseTaskStatus, StatusMeta> = {
  todo: { labelAr: "قيد الانتظار", labelEn: "To do", tone: "muted" },
  in_progress: { labelAr: "قيد التنفيذ", labelEn: "In progress", tone: "info" },
  blocked: { labelAr: "مُعطّلة", labelEn: "Blocked", tone: "danger" },
  done: { labelAr: "مكتملة", labelEn: "Done", tone: "success" },
};

/** Tailwind class sets per tone for the subtle "badge" treatment. */
export const TONE_BADGE_CLASS: Record<StatusTone, string> = {
  success:
    "bg-success-subtle text-success-subtle-foreground ring-1 ring-inset ring-success-border",
  warning:
    "bg-warning-subtle text-warning-subtle-foreground ring-1 ring-inset ring-warning-border",
  danger:
    "bg-danger-subtle text-danger-subtle-foreground ring-1 ring-inset ring-danger-border",
  critical:
    "bg-critical-subtle text-critical-subtle-foreground ring-1 ring-inset ring-critical-border",
  info: "bg-info-subtle text-info-subtle-foreground ring-1 ring-inset ring-info-border",
  muted: "bg-muted text-muted-foreground ring-1 ring-inset ring-border",
};

/** Solid dot colour per tone (for row-leading severity dots). */
export const TONE_DOT_CLASS: Record<StatusTone, string> = {
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  critical: "bg-critical",
  info: "bg-info",
  muted: "bg-muted-foreground/50",
};
