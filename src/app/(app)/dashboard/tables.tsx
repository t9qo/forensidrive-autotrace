"use client";

import type { ClaimListItem, WazuhAlertListItem } from "@/domain";
import type { DataColumn } from "@/components/primitives/data-table";
import type { Locale } from "@/lib/i18n/config";
import { TechnicalValue } from "@/components/primitives/technical-value";
import { RiskScoreCompact, SeverityBadge, ClaimStatusBadge } from "@/components/domain";
import { formatMoney, formatRelativeTime } from "@/lib/format";

/**
 * Compact column sets for the two dashboard preview tables. Kept local to the
 * route (not the shared `table-columns.tsx`) so the fuller list-page tables are
 * untouched. Every column has an explicit width → `table-layout: fixed`: columns
 * never push their siblings, extra space flows mostly to the flexible column
 * (rule / policyholder), and a genuinely cramped card scrolls horizontally
 * (last resort) rather than crushing text.
 *
 * Wazuh priority: severity · rule/description · agent/asset · timestamp.
 * Claims:         claim id · policyholder · amount · risk · status.
 */

export function dashboardAlertColumns(
  locale: Locale,
): DataColumn<WazuhAlertListItem>[] {
  return [
    {
      id: "severity",
      header: "الخطورة",
      width: "5.75rem",
      cellClassName: "whitespace-nowrap",
      cell: ({ row }) => (
        <SeverityBadge severity={row.original.severity} ruleLevel={row.original.ruleLevel} />
      ),
    },
    {
      id: "rule",
      header: "القاعدة",
      width: "16rem", // flexible: absorbs most of the extra width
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
      width: "8.5rem",
      cell: ({ row }) => (
        <div className="flex min-w-0 flex-col gap-0.5">
          <TechnicalValue
            value={row.original.agent.name}
            copyable={false}
            truncate={16}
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
      width: "5rem",
      cellClassName: "whitespace-nowrap",
      cell: ({ row }) => (
        <span className="text-2xs text-muted-foreground">
          {formatRelativeTime(row.original.timestamp, locale)}
        </span>
      ),
    },
  ];
}

export function dashboardClaimColumns(locale: Locale): DataColumn<ClaimListItem>[] {
  return [
    {
      id: "claimId",
      header: "معرّف المطالبة",
      width: "7.25rem",
      cellClassName: "whitespace-nowrap",
      cell: ({ row }) => (
        <TechnicalValue value={row.original.claimId} kind="claim_id" copyable={false} />
      ),
    },
    {
      id: "policyholder",
      header: "حامل الوثيقة",
      width: "9rem", // flexible: absorbs extra width; long names truncate + tooltip
      cell: ({ row }) => (
        <span className="block truncate text-sm" title={row.original.policyholderName}>
          {row.original.policyholderName}
        </span>
      ),
    },
    {
      id: "amount",
      header: "المبلغ",
      width: "5.75rem",
      cellClassName: "whitespace-nowrap",
      cell: ({ row }) => (
        <span className="text-sm tabular-nums">
          {formatMoney(row.original.claimAmount, locale)}
        </span>
      ),
    },
    {
      id: "risk",
      header: "درجة المخاطر",
      width: "6rem",
      cellClassName: "whitespace-nowrap",
      cell: ({ row }) => (
        <RiskScoreCompact value={row.original.riskValue} band={row.original.riskBand} />
      ),
    },
    {
      id: "status",
      header: "الحالة",
      width: "6rem",
      cellClassName: "whitespace-nowrap",
      cell: ({ row }) => <ClaimStatusBadge status={row.original.status} />,
    },
  ];
}
