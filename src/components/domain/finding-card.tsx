"use client";

import * as React from "react";
import Link from "next/link";
import { Flag, FolderLock, ShieldAlert } from "lucide-react";
import type { Finding } from "@/domain";
import { cn } from "@/lib/utils";
import { formatRelativeTime } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SeverityBadge } from "./severity-badge";
import { SimulationTag } from "./simulation-banner";
import { useI18n } from "@/lib/i18n/provider";

const CONFIDENCE_LABEL = { low: "ثقة منخفضة", medium: "ثقة متوسطة", high: "ثقة عالية" } as const;

/** A single investigative finding. Simulated findings are visibly tagged. */
export function FindingCard({
  finding,
  className,
  compact,
}: {
  finding: Finding;
  className?: string;
  /** Clamp the description (overview previews). */
  compact?: boolean;
}) {
  const { locale } = useI18n();
  return (
    <Card
      className={cn("flex flex-col gap-2 p-3", finding.simulated && "border-warning-border", className)}
      data-simulation={finding.simulated ? "" : undefined}
    >
      <div className="flex items-start gap-2">
        <Flag className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
        <span className="min-w-0 flex-1 text-sm font-medium leading-snug text-foreground">
          {finding.title}
        </span>
        <SeverityBadge severity={finding.severity} className="mt-0.5 shrink-0" />
      </div>

      <p
        className={cn(
          "prose-ar text-xs text-muted-foreground",
          compact && "line-clamp-3",
        )}
      >
        {finding.description}
      </p>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-2xs text-muted-foreground">
        <Badge variant="muted">{CONFIDENCE_LABEL[finding.confidence]}</Badge>
        {finding.simulated && <SimulationTag />}
        <span>{finding.author.name}</span>
        <span aria-hidden>·</span>
        <time dateTime={finding.createdAt}>{formatRelativeTime(finding.createdAt, locale)}</time>
        {finding.supportingEvidenceIds.map((id) => (
          <Link key={id} href={`/evidence/${id}`} className="inline-flex items-center gap-0.5 hover:text-primary">
            <FolderLock className="size-3" />
            <span className="technical-value">{id}</span>
          </Link>
        ))}
        {finding.supportingAlertIds.map((id) => (
          <Link key={id} href={`/alerts/${id}`} className="inline-flex items-center gap-0.5 hover:text-primary">
            <ShieldAlert className="size-3" />
            <span className="technical-value">{id}</span>
          </Link>
        ))}
      </div>
    </Card>
  );
}
