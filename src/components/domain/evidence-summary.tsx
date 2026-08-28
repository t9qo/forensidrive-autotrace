"use client";

import * as React from "react";
import Link from "next/link";
import { Lock, FileDigit, ShieldAlert } from "lucide-react";
import type { Evidence, EvidenceSource } from "@/domain";
import { cn } from "@/lib/utils";
import { formatBytes, formatDateTime } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TechnicalValue } from "@/components/primitives/technical-value";
import { CopyButton } from "@/components/primitives/copy-button";
import { DefinitionList } from "@/components/primitives/definition-list";
import { EvidenceIntegrityBadge } from "./status-badges";
import { useI18n } from "@/lib/i18n/provider";

const SOURCE_LABEL: Record<EvidenceSource, string> = {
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

/** Full 64-char hash, wrapping, mono, LTR-isolated, with copy. */
function HashBlock({ value, label }: { value: string; label: string }) {
  return (
    <span className="flex items-start gap-1.5">
      <code
        dir="ltr"
        className="technical-value min-w-0 flex-1 break-all text-xs leading-relaxed text-foreground"
      >
        {value}
      </code>
      <CopyButton value={value} label={`${label} — نسخ`} className="mt-0.5" />
    </span>
  );
}

/** Forensic evidence header — treats the file as an exhibit, not an upload. */
export function EvidenceSummary({ evidence, className }: { evidence: Evidence; className?: string }) {
  const { locale } = useI18n();
  const e = evidence;

  return (
    <Card className={cn("flex flex-col gap-4 p-4", className)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <FileDigit className="size-4 shrink-0 text-muted-foreground" />
            <TechnicalValue value={e.evidenceId} kind="evidence_id" />
            {e.sealed && (
              <Badge variant="info" className="gap-1">
                <Lock className="size-3" />
                مختوم
              </Badge>
            )}
          </div>
          <span
            dir="ltr"
            title={e.filename}
            className="truncate text-start text-sm text-foreground [unicode-bidi:isolate]"
          >
            {e.filename}
          </span>
          {e.caseId && (
            <Link
              href={`/investigations/${e.caseId}`}
              className="inline-flex w-fit items-center gap-1 text-xs text-primary hover:underline"
            >
              <ShieldAlert className="size-3 shrink-0" />
              القضية المرتبطة
            </Link>
          )}
        </div>
        <EvidenceIntegrityBadge status={e.integrityStatus} />
      </div>

      <div className="h-px bg-border" />

      <DefinitionList
        columns={3}
        items={[
          {
            term: "SHA-256",
            wide: true,
            description: <HashBlock value={e.sha256} label="SHA-256" />,
          },
          ...(e.md5
            ? [
                {
                  term: "MD5",
                  wide: true,
                  description: <HashBlock value={e.md5} label="MD5" />,
                },
              ]
            : []),
          {
            term: "نوع الملف (MIME)",
            description: <TechnicalValue value={e.mimeType} copyable={false} />,
          },
          {
            term: "الحجم",
            description: (
              <span dir="ltr" className="inline-block tabular-nums">
                {formatBytes(e.sizeBytes, locale)}
              </span>
            ),
          },
          { term: "المصدر", description: SOURCE_LABEL[e.source] },
          { term: "استحوذ عليه", description: e.acquiredBy.name },
          { term: "وقت الاستحواذ", description: formatDateTime(e.acquiredAt, locale) },
          ...(e.lastVerifiedAt
            ? [{ term: "آخر تحقق", description: formatDateTime(e.lastVerifiedAt, locale) }]
            : []),
          ...(e.storageLocation
            ? [
                {
                  term: "موقع التخزين",
                  wide: true,
                  description: (
                    <TechnicalValue value={e.storageLocation} kind="url" truncate={56} />
                  ),
                },
              ]
            : []),
        ]}
      />

      {e.description && (
        <p className="prose-ar rounded-sm bg-muted/40 p-3 text-sm text-foreground/90">
          {e.description}
        </p>
      )}
    </Card>
  );
}
