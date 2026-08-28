"use client";

import * as React from "react";
import Link from "next/link";
import {
  CalendarClock,
  FileText,
  FolderLock,
  ShieldAlert,
  Car,
  Users,
  Flag,
} from "lucide-react";
import type { Investigation } from "@/domain";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TechnicalValue } from "@/components/primitives/technical-value";
import { CaseStatusBadge, DispositionBadge, PriorityBadge } from "./status-badges";
import { useI18n } from "@/lib/i18n/provider";

interface CaseSummaryProps {
  investigation: Investigation;
  className?: string;
}

function LinkStat({
  href,
  icon: Icon,
  label,
  value,
}: {
  href?: string;
  icon: typeof Car;
  label: string;
  value: React.ReactNode;
}) {
  const body = (
    <span className="flex items-center gap-1.5 text-xs">
      <Icon className="size-3.5 text-muted-foreground" />
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium text-foreground">{value}</span>
    </span>
  );
  return href ? (
    <Link href={href} className="hover:underline">
      {body}
    </Link>
  ) : (
    body
  );
}

/** Investigation Workspace case header. */
export function CaseSummary({ investigation: inv, className }: CaseSummaryProps) {
  const { locale } = useI18n();

  return (
    <Card className={cn("flex flex-col gap-4 p-4", className)}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <TechnicalValue value={inv.caseId} kind="case_id" />
            <CaseStatusBadge status={inv.status} />
            <PriorityBadge priority={inv.priority} />
            {inv.disposition && <DispositionBadge disposition={inv.disposition} />}
          </div>
          <h2 className="text-lg font-semibold text-foreground">{inv.title}</h2>
          {inv.classification && (
            <Badge variant="outline" className="w-fit">{inv.classification}</Badge>
          )}
        </div>

        <div className="flex flex-col items-end gap-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Users className="size-3" />
            المحقق الرئيسي: <span className="text-foreground">{inv.leadInvestigator.name}</span>
          </span>
          {inv.analysts.length > 0 && (
            <span>محللون: {inv.analysts.map((a) => a.name).join("، ")}</span>
          )}
          {inv.openedAt && (
            <span className="inline-flex items-center gap-1">
              <CalendarClock className="size-3" />
              فُتحت {formatDate(inv.openedAt, locale)}
              {inv.closedAt && ` · أُغلقت ${formatDate(inv.closedAt, locale)}`}
            </span>
          )}
        </div>
      </div>

      {inv.summary && (
        <p className="prose-ar rounded-sm bg-muted/40 p-3 text-sm text-foreground/90">
          {inv.summary}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border pt-3">
        {inv.linkedClaimId && (
          <LinkStat
            href={`/claims/${inv.linkedClaimId}`}
            icon={FileText}
            label="المطالبة"
            value={<span className="text-primary">عرض</span>}
          />
        )}
        {inv.linkedVehicleId && (
          <LinkStat
            href={`/vehicles/${inv.linkedVehicleId}`}
            icon={Car}
            label="المركبة"
            value={<span className="text-primary">عرض</span>}
          />
        )}
        <LinkStat icon={FolderLock} label="الأدلة" value={inv.evidenceCount ?? inv.linkedEvidenceIds.length} />
        <LinkStat icon={ShieldAlert} label="التنبيهات" value={inv.alertCount ?? inv.linkedAlertIds.length} />
        <LinkStat icon={Flag} label="الاستنتاجات" value={inv.findingCount} />
      </div>
    </Card>
  );
}
