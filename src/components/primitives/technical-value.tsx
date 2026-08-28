"use client";

import * as React from "react";
import type { TechnicalValueKind } from "@/domain";
import { cn } from "@/lib/utils";
import { groupHash } from "@/lib/format";
import { CopyButton } from "./copy-button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

/* ---------------------------------------------------------------------------
 * TechnicalValue — the single mechanism for rendering values that must stay
 * left-to-right and machine-precise inside the Arabic (RTL) layout: VIN,
 * plate, IP, hash, URL, Wazuh rule id, Case/Claim/Evidence ids, etc.
 *
 * Rules enforced here so no screen has to think about it:
 *  - `dir="ltr"` + `unicode-bidi: isolate` (via .technical-value)
 *  - monospace + tabular numerals
 *  - optional truncation (middle for hashes, end otherwise) with full value in
 *    a tooltip and always the untruncated value on the clipboard
 * ------------------------------------------------------------------------- */

const KIND_LABEL: Record<TechnicalValueKind, string> = {
  vin: "رقم الهيكل (VIN)",
  plate: "رقم اللوحة",
  ip: "عنوان IP",
  hash: "بصمة تعمية",
  url: "رابط",
  wazuh_rule_id: "معرّف قاعدة Wazuh",
  case_id: "معرّف القضية",
  claim_id: "معرّف المطالبة",
  evidence_id: "معرّف الدليل",
  policy_id: "رقم الوثيقة",
  phone: "رقم هاتف",
  email: "بريد إلكتروني",
  coordinates: "إحداثيات",
  device_id: "معرّف جهاز",
  generic: "قيمة تقنية",
};

export interface TechnicalValueProps {
  value: string;
  kind?: TechnicalValueKind;
  /** Show the copy affordance. Default: true. */
  copyable?: boolean;
  /**
   * Truncate long values. `true` uses a sensible default per kind; a number
   * caps the visible characters. Hashes truncate in the middle.
   */
  truncate?: boolean | number;
  /** Render as a monospace chip with a subtle surface. */
  chip?: boolean;
  className?: string;
  /** Optional click handler (e.g. navigate to the entity). */
  onClick?: () => void;
}

function truncateValue(value: string, kind: TechnicalValueKind, cap: number): string {
  if (value.length <= cap) return value;
  if (kind === "hash" || kind === "vin") {
    const head = Math.ceil(cap / 2) - 1;
    const tail = Math.floor(cap / 2) - 1;
    return `${value.slice(0, head)}…${value.slice(-tail)}`;
  }
  return `${value.slice(0, cap - 1)}…`;
}

const DEFAULT_CAP: Partial<Record<TechnicalValueKind, number>> = {
  hash: 18,
  url: 40,
  vin: 17,
};

export function TechnicalValue({
  value,
  kind = "generic",
  copyable = true,
  truncate = false,
  chip = false,
  className,
  onClick,
}: TechnicalValueProps) {
  const cap =
    typeof truncate === "number" ? truncate : DEFAULT_CAP[kind] ?? (truncate ? 24 : 0);
  const display = cap ? truncateValue(value, kind, cap) : value;
  const isTruncated = display !== value;

  const content = (
    <span
      dir="ltr"
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      className={cn(
        "technical-value inline-flex items-center gap-1 text-[0.9em] leading-none",
        onClick && "cursor-pointer hover:text-primary hover:underline",
        chip &&
          "rounded-sm border border-border bg-muted/60 px-1.5 py-0.5 text-xs text-foreground",
      )}
      aria-label={`${KIND_LABEL[kind]}: ${value}`}
    >
      {kind === "hash" && !isTruncated ? groupHash(value) : display}
    </span>
  );

  return (
    <span
      className={cn("inline-flex max-w-full items-center gap-1 align-middle", className)}
    >
      {isTruncated ? (
        <Tooltip>
          <TooltipTrigger asChild>{content}</TooltipTrigger>
          <TooltipContent>
            <span dir="ltr" className="technical-value text-2xs">
              {value}
            </span>
          </TooltipContent>
        </Tooltip>
      ) : (
        content
      )}
      {copyable && <CopyButton value={value} label={`${KIND_LABEL[kind]} — نسخ`} />}
    </span>
  );
}
