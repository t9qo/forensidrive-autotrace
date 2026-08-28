import { isoMinus } from "../lib";

export interface MockReport {
  id: string;
  title: string;
  investigationId: string;
  caseRef: string;
  type: "preliminary" | "final" | "evidence_summary" | "referral";
  status: "draft" | "in_review" | "approved" | "published";
  generatedBy: string;
  generatedAt: string;
}

export const MOCK_REPORTS: MockReport[] = [
  {
    id: "rep-19",
    title: "تقرير التحقيق الأولي — CASE-2026-0142",
    investigationId: "inv-0142",
    caseRef: "CASE-2026-0142",
    type: "preliminary",
    status: "in_review",
    generatedBy: "خالد الشمري",
    generatedAt: isoMinus({ hours: 12 }),
  },
  {
    id: "rep-14",
    title: "تقرير إحالة نيابية — CASE-2026-0131",
    investigationId: "inv-0131",
    caseRef: "CASE-2026-0131",
    type: "referral",
    status: "approved",
    generatedBy: "نورة العتيبي",
    generatedAt: isoMinus({ days: 6 }),
  },
  {
    id: "rep-15",
    title: "ملخص الأدلة الرقمية — CASE-2026-0131",
    investigationId: "inv-0131",
    caseRef: "CASE-2026-0131",
    type: "evidence_summary",
    status: "published",
    generatedBy: "سلطان الدوسري",
    generatedAt: isoMinus({ days: 7 }),
  },
  {
    id: "rep-20",
    title: "تقرير التحقيق النهائي — CASE-2026-0148",
    investigationId: "inv-0148",
    caseRef: "CASE-2026-0148",
    type: "final",
    status: "draft",
    generatedBy: "ريم القحطاني",
    generatedAt: isoMinus({ hours: 3 }),
  },
];
