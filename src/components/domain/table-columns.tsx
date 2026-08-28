"use client";

import Link from "next/link";
import { Link2, Lock } from "lucide-react";
import type {
  AccidentListItem,
  ClaimListItem,
  EvidenceListItem,
  InvestigationListItem,
  User,
  VehicleListItem,
  WazuhAlertListItem,
} from "@/domain";
import type { DataColumn } from "@/components/primitives/data-table";
import { TechnicalValue } from "@/components/primitives/technical-value";
import { formatBytes, formatDate, formatMoney, formatRelativeTime } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import {
  ClaimStatusBadge,
  CaseStatusBadge,
  DispositionBadge,
  EvidenceIntegrityBadge,
  PriorityBadge,
} from "./status-badges";
import { RiskScoreCompact } from "./risk-score";
import { SeverityBadge } from "./severity-badge";

/**
 * Reusable column definitions. List screens and workspace tabs both consume
 * these — no per-page table components. Pass the current `locale` for date/money
 * formatting.
 */

const EVIDENCE_SOURCE_AR: Record<string, string> = {
  device_extraction: "استخراج جهاز",
  cctv: "كاميرات مراقبة",
  dashcam: "كاميرا مركبة",
  telematics: "بيانات تتبّع",
  document_upload: "مستند مرفوع",
  network_capture: "التقاط شبكة",
  mobile_forensics: "أدلة الهواتف",
  external_partner: "جهة خارجية",
  field_photo: "معاينة ميدانية",
};

const VEHICLE_STATUS_AR: Record<string, string> = {
  active: "نشط",
  inactive: "غير نشط",
  device_offline: "الجهاز غير متصل",
  decommissioned: "مسحوب",
};

const ACCIDENT_TYPE_AR: Record<string, string> = {
  collision: "تصادم",
  single_vehicle: "مركبة واحدة",
  theft: "سرقة",
  fire: "حريق",
  flood: "غرق",
  vandalism: "تخريب",
  hail: "بَرَد",
  rollover: "انقلاب",
  animal: "حيوان",
  other: "أخرى",
};

const ROLE_AR: Record<string, string> = {
  investigator: "محقق",
  analyst: "محلل",
  soc_analyst: "محلل عمليات أمنية",
  supervisor: "مشرف",
  admin: "مدير النظام",
  auditor: "مدقق",
};

export function claimColumns(locale: Locale): DataColumn<ClaimListItem>[] {
  return [
    {
      id: "claimId",
      header: "معرّف المطالبة",
      sortKey: "claimId",
      cell: ({ row }) => <TechnicalValue value={row.original.claimId} kind="claim_id" copyable={false} />,
    },
    { id: "policyholder", header: "حامل الوثيقة", cell: ({ row }) => row.original.policyholderName },
    {
      id: "vehicle",
      header: "المركبة",
      cell: ({ row }) => (
        <div className="flex flex-col">
          <span className="text-sm">{row.original.vehicleLabel}</span>
          <TechnicalValue value={row.original.plate} kind="plate" copyable={false} />
        </div>
      ),
    },
    {
      id: "incidentDate",
      header: "تاريخ الحادث",
      sortKey: "incidentDate",
      cell: ({ row }) => (
        <span className="whitespace-nowrap text-xs text-muted-foreground">
          {formatDate(row.original.incidentDate, locale)}
        </span>
      ),
    },
    {
      id: "amount",
      header: "المبلغ",
      sortKey: "claimAmount",
      cell: ({ row }) => (
        <span className="tabular-nums">{formatMoney(row.original.claimAmount, locale)}</span>
      ),
    },
    {
      id: "risk",
      header: "درجة المخاطر",
      sortKey: "riskValue",
      cell: ({ row }) => (
        <RiskScoreCompact value={row.original.riskValue} band={row.original.riskBand} />
      ),
    },
    { id: "status", header: "الحالة", cell: ({ row }) => <ClaimStatusBadge status={row.original.status} /> },
    {
      id: "investigator",
      header: "المحقق",
      cell: ({ row }) => (
        <span className="text-xs text-muted-foreground">
          {row.original.assignedInvestigatorName ?? "غير مُسند"}
        </span>
      ),
    },
  ];
}

export function investigationColumns(locale: Locale): DataColumn<InvestigationListItem>[] {
  return [
    {
      id: "caseId",
      header: "معرّف القضية",
      sortKey: "caseId",
      cell: ({ row }) => <TechnicalValue value={row.original.caseId} kind="case_id" copyable={false} />,
    },
    {
      id: "title",
      header: "العنوان",
      cell: ({ row }) => <span className="line-clamp-1 text-sm">{row.original.title}</span>,
    },
    { id: "status", header: "الحالة", cell: ({ row }) => <CaseStatusBadge status={row.original.status} /> },
    { id: "priority", header: "الأولوية", cell: ({ row }) => <PriorityBadge priority={row.original.priority} /> },
    {
      id: "disposition",
      header: "النتيجة",
      cell: ({ row }) =>
        row.original.disposition ? <DispositionBadge disposition={row.original.disposition} /> : <span className="text-2xs text-muted-foreground">—</span>,
    },
    {
      id: "findings",
      header: "الاستنتاجات",
      cell: ({ row }) => <span className="tabular-nums">{row.original.findingCount}</span>,
    },
    {
      id: "updatedAt",
      header: "آخر تحديث",
      sortKey: "updatedAt",
      cell: ({ row }) => (
        <span className="whitespace-nowrap text-2xs text-muted-foreground">
          {row.original.updatedAt ? formatRelativeTime(row.original.updatedAt, locale) : "—"}
        </span>
      ),
    },
    {
      id: "lead",
      header: "المحقق الرئيسي",
      cell: ({ row }) => <span className="text-xs text-muted-foreground">{row.original.leadInvestigatorName}</span>,
    },
  ];
}

export function evidenceColumns(locale: Locale): DataColumn<EvidenceListItem>[] {
  return [
    {
      id: "evidenceId",
      header: "معرّف الدليل",
      sortKey: "evidenceId",
      width: "9rem",
      cellClassName: "whitespace-nowrap",
      cell: ({ row }) => (
        <span className="inline-flex items-center gap-1.5">
          <TechnicalValue value={row.original.evidenceId} kind="evidence_id" copyable={false} />
          {row.original.sealed && <Lock className="size-3 shrink-0 text-info" />}
        </span>
      ),
    },
    {
      id: "filename",
      header: "اسم الملف",
      width: "13rem", // flexible: absorbs extra width; long names truncate + tooltip
      cell: ({ row }) => (
        <span
          dir="ltr"
          title={row.original.filename}
          className="block truncate text-start text-sm [unicode-bidi:isolate]"
        >
          {row.original.filename}
        </span>
      ),
    },
    {
      id: "sha256",
      header: "SHA-256",
      width: "10rem",
      cellClassName: "whitespace-nowrap",
      cell: ({ row }) => (
        <TechnicalValue value={row.original.sha256} kind="hash" truncate={18} />
      ),
    },
    {
      id: "size",
      header: "الحجم",
      sortKey: "sizeBytes",
      width: "5.5rem",
      cellClassName: "whitespace-nowrap",
      cell: ({ row }) => (
        <span dir="ltr" className="inline-block text-xs tabular-nums">
          {formatBytes(row.original.sizeBytes, locale)}
        </span>
      ),
    },
    {
      id: "source",
      header: "المصدر",
      width: "7rem",
      cell: ({ row }) => (
        <span className="text-xs text-muted-foreground">
          {EVIDENCE_SOURCE_AR[row.original.source] ?? row.original.source}
        </span>
      ),
    },
    {
      id: "acquiredAt",
      header: "وقت الاستحواذ",
      sortKey: "acquiredAt",
      width: "6.5rem",
      cellClassName: "whitespace-nowrap",
      cell: ({ row }) => (
        <span className="text-2xs text-muted-foreground">
          {formatDate(row.original.acquiredAt, locale)}
        </span>
      ),
    },
    {
      id: "integrity",
      header: "السلامة",
      width: "7rem",
      cellClassName: "whitespace-nowrap",
      cell: ({ row }) => <EvidenceIntegrityBadge status={row.original.integrityStatus} />,
    },
  ];
}

export function alertColumns(
  locale: Locale,
  opts: { hideCase?: boolean } = {},
): DataColumn<WazuhAlertListItem>[] {
  const cols: DataColumn<WazuhAlertListItem>[] = [
    {
      id: "severity",
      header: "الخطورة",
      sortKey: "ruleLevel",
      width: "6.25rem",
      cellClassName: "whitespace-nowrap",
      // SeverityBadge carries its own dot + numeric level — no separate dot.
      cell: ({ row }) => (
        <SeverityBadge severity={row.original.severity} ruleLevel={row.original.ruleLevel} />
      ),
    },
    {
      id: "rule",
      header: "القاعدة",
      width: "18rem", // flexible: absorbs the extra width
      cell: ({ row }) => (
        <div className="flex min-w-0 flex-col gap-1">
          <span className="line-clamp-2 text-sm leading-normal">
            {row.original.ruleDescription}
          </span>
          <TechnicalValue
            value={row.original.ruleId}
            kind="wazuh_rule_id"
            copyable={false}
            className="text-xs text-muted-foreground"
          />
        </div>
      ),
    },
    {
      id: "agent",
      header: "الوكيل / الأصل",
      width: "10rem",
      cell: ({ row }) => (
        <div className="flex min-w-0 flex-col gap-0.5">
          <TechnicalValue
            value={row.original.agent.name}
            copyable={false}
            truncate={20}
            className="text-xs"
          />
          {row.original.assetLabel && (
            <span
              dir="auto"
              className="truncate text-2xs leading-snug text-muted-foreground [unicode-bidi:isolate]"
            >
              {row.original.assetLabel}
            </span>
          )}
        </div>
      ),
    },
    {
      id: "time",
      header: "التوقيت",
      sortKey: "timestamp",
      width: "5.5rem",
      cellClassName: "whitespace-nowrap",
      cell: ({ row }) => (
        <span className="text-2xs text-muted-foreground">
          {formatRelativeTime(row.original.timestamp, locale)}
        </span>
      ),
    },
  ];
  if (!opts.hideCase) {
    cols.push({
      id: "case",
      header: "القضية",
      width: "5rem",
      cellClassName: "whitespace-nowrap",
      cell: ({ row }) =>
        row.original.linkedCaseId ? (
          <Link
            href={`/investigations/${row.original.linkedCaseId}`}
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
            title="القضية المرتبطة"
          >
            <Link2 className="size-3 shrink-0" />
            مرتبطة
          </Link>
        ) : (
          <span className="text-2xs text-muted-foreground">—</span>
        ),
    });
  }
  return cols;
}

export function vehicleColumns(locale: Locale): DataColumn<VehicleListItem>[] {
  return [
    {
      id: "vin",
      header: "رقم الهيكل (VIN)",
      cell: ({ row }) => <TechnicalValue value={row.original.vin} kind="vin" truncate={17} />,
    },
    {
      id: "plate",
      header: "اللوحة",
      cell: ({ row }) => <TechnicalValue value={row.original.plate} kind="plate" copyable={false} />,
    },
    {
      id: "model",
      header: "الطراز",
      cell: ({ row }) => (
        <span className="text-sm">
          {row.original.make} {row.original.model}{" "}
          <span className="text-muted-foreground">{row.original.year || ""}</span>
        </span>
      ),
    },
    { id: "owner", header: "المالك", cell: ({ row }) => <span className="text-xs">{row.original.ownerName}</span> },
    {
      id: "status",
      header: "حالة المراقبة",
      cell: ({ row }) => (
        <span className="text-xs text-muted-foreground">
          {VEHICLE_STATUS_AR[row.original.monitoringStatus] ?? row.original.monitoringStatus}
        </span>
      ),
    },
    {
      id: "claims",
      header: "مطالبات مفتوحة",
      cell: ({ row }) => <span className="tabular-nums">{row.original.openClaimCount}</span>,
    },
    {
      id: "lastSeen",
      header: "آخر إشارة",
      sortKey: "lastTelemetryAt",
      cell: ({ row }) => (
        <span className="whitespace-nowrap text-2xs text-muted-foreground">
          {row.original.lastTelemetryAt ? formatRelativeTime(row.original.lastTelemetryAt, locale) : "—"}
        </span>
      ),
    },
  ];
}

export function accidentColumns(locale: Locale): DataColumn<AccidentListItem>[] {
  return [
    {
      id: "ref",
      header: "المرجع",
      cell: ({ row }) => <TechnicalValue value={row.original.reference} copyable={false} />,
    },
    {
      id: "type",
      header: "النوع",
      cell: ({ row }) => (
        <span className="text-sm">{ACCIDENT_TYPE_AR[row.original.type] ?? row.original.type}</span>
      ),
    },
    {
      id: "severity",
      header: "الخطورة",
      sortKey: "severity",
      cell: ({ row }) => <SeverityBadge severity={row.original.severity} />,
    },
    {
      id: "occurredAt",
      header: "وقت الوقوع",
      sortKey: "occurredAt",
      cell: ({ row }) => (
        <span className="whitespace-nowrap text-xs text-muted-foreground">
          {formatDate(row.original.occurredAt, locale)}
        </span>
      ),
    },
    {
      id: "location",
      header: "الموقع",
      cell: ({ row }) => (
        <span className="line-clamp-1 text-xs text-muted-foreground">
          {[row.original.location.address, row.original.location.city].filter(Boolean).join("، ") || "—"}
        </span>
      ),
    },
    {
      id: "corroborated",
      header: "مطابقة التتبّع",
      cell: ({ row }) =>
        row.original.telematicsCorroborated == null ? (
          <span className="text-2xs text-muted-foreground">—</span>
        ) : row.original.telematicsCorroborated ? (
          <span className="text-xs text-success">مطابقة</span>
        ) : (
          <span className="text-xs text-danger">غير مطابقة</span>
        ),
    },
    {
      id: "claim",
      header: "المطالبة",
      cell: ({ row }) =>
        row.original.claimId ? (
          <Link
            href={`/claims/${row.original.claimId}`}
            onClick={(e) => e.stopPropagation()}
            className="technical-value text-xs text-primary hover:underline"
          >
            {row.original.claimId}
          </Link>
        ) : (
          <span className="text-2xs text-muted-foreground">—</span>
        ),
    },
  ];
}

export function userColumns(locale: Locale): DataColumn<User>[] {
  return [
    { id: "name", header: "الاسم", cell: ({ row }) => <span className="text-sm font-medium">{row.original.name}</span> },
    {
      id: "email",
      header: "البريد",
      cell: ({ row }) => <TechnicalValue value={row.original.email} kind="email" copyable={false} />,
    },
    {
      id: "role",
      header: "الدور",
      cell: ({ row }) => (
        <span className="text-xs text-muted-foreground">{ROLE_AR[row.original.role] ?? row.original.role}</span>
      ),
    },
    { id: "team", header: "الفريق", cell: ({ row }) => <span className="text-xs">{row.original.team ?? "—"}</span> },
    {
      id: "lastActive",
      header: "آخر نشاط",
      cell: ({ row }) => (
        <span className="whitespace-nowrap text-2xs text-muted-foreground">
          {row.original.lastActiveAt ? formatRelativeTime(row.original.lastActiveAt, locale) : "—"}
        </span>
      ),
    },
    {
      id: "status",
      header: "الحالة",
      cell: ({ row }) => (
        <span className={row.original.active ? "text-xs text-success" : "text-xs text-muted-foreground"}>
          {row.original.active ? "نشط" : "معطّل"}
        </span>
      ),
    },
  ];
}
