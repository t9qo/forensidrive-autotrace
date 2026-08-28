"use client";

import * as React from "react";
import Link from "next/link";
import { Link2 } from "lucide-react";
import type { WazuhAlertListItem } from "@/domain";
import { cn } from "@/lib/utils";
import { formatRelativeTime } from "@/lib/format";
import { TableCell, TableRow } from "@/components/ui/table";
import { TechnicalValue } from "@/components/primitives/technical-value";
import { SeverityDot, SeverityBadge } from "./severity-badge";
import { AlertStatusBadge } from "./status-badges";
import { useI18n } from "@/lib/i18n/provider";

export const WAZUH_ALERT_COLUMNS = [
  { key: "severity", labelAr: "الخطورة", labelEn: "Severity" },
  { key: "rule", labelAr: "القاعدة", labelEn: "Rule" },
  { key: "agent", labelAr: "الوكيل / الأصل", labelEn: "Agent / Asset" },
  { key: "time", labelAr: "التوقيت", labelEn: "Time" },
  { key: "status", labelAr: "الحالة", labelEn: "Status" },
  { key: "case", labelAr: "القضية", labelEn: "Case" },
] as const;

interface WazuhAlertRowProps {
  alert: WazuhAlertListItem;
  onSelect?: (alert: WazuhAlertListItem) => void;
  selected?: boolean;
  /** Hide the linked-case column (e.g. when already inside a case). */
  hideCaseColumn?: boolean;
}

/**
 * One operational alert row — Wazuh "Security Events" density. Severity is
 * carried by a leading dot + badge (level shown numerically), the rule id is
 * LTR, and everything is scannable at a glance.
 */
export function WazuhAlertRow({
  alert,
  onSelect,
  selected,
  hideCaseColumn,
}: WazuhAlertRowProps) {
  const { locale } = useI18n();

  return (
    <TableRow
      data-state={selected ? "selected" : undefined}
      onClick={() => onSelect?.(alert)}
      className={cn(onSelect && "cursor-pointer")}
    >
      <TableCell className="w-[7.5rem]">
        <div className="flex items-center gap-2">
          <SeverityDot severity={alert.severity} />
          <SeverityBadge severity={alert.severity} ruleLevel={alert.ruleLevel} />
        </div>
      </TableCell>

      <TableCell className="max-w-[22rem]">
        <div className="flex flex-col gap-0.5">
          <span className="truncate text-sm text-foreground">{alert.ruleDescription}</span>
          <TechnicalValue value={alert.ruleId} kind="wazuh_rule_id" copyable={false} />
        </div>
      </TableCell>

      <TableCell className="max-w-[16rem]">
        <div className="flex flex-col gap-0.5">
          <TechnicalValue value={alert.agent.name} kind="generic" copyable={false} />
          {alert.assetLabel && (
            <span className="truncate text-2xs text-muted-foreground">{alert.assetLabel}</span>
          )}
        </div>
      </TableCell>

      <TableCell className="whitespace-nowrap text-2xs text-muted-foreground">
        {formatRelativeTime(alert.timestamp, locale)}
      </TableCell>

      <TableCell>
        <AlertStatusBadge status={alert.status} />
      </TableCell>

      {!hideCaseColumn && (
        <TableCell>
          {alert.linkedCaseId ? (
            <Link
              href={`/investigations/${alert.linkedCaseId}`}
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
            >
              <Link2 className="size-3" />
              <span className="technical-value">{alert.linkedCaseId}</span>
            </Link>
          ) : (
            <span className="text-2xs text-muted-foreground">—</span>
          )}
        </TableCell>
      )}
    </TableRow>
  );
}
