"use client";

import * as React from "react";
import type { AuditLogEntry } from "@/domain";
import { cn } from "@/lib/utils";
import { formatDateTime } from "@/lib/format";
import { TechnicalValue } from "@/components/primitives/technical-value";
import { EmptyState } from "@/components/primitives/empty-state";
import { useI18n } from "@/lib/i18n/provider";

/**
 * Immutable audit trail. Monospace action codes, precise timestamps, actor + IP,
 * and a field-level before/after diff where present.
 */
export function AuditLogList({
  entries,
  className,
}: {
  entries: AuditLogEntry[];
  className?: string;
}) {
  const { locale } = useI18n();
  const ordered = [...entries].sort((a, b) => +new Date(b.at) - +new Date(a.at));

  if (ordered.length === 0) {
    return <EmptyState title="لا توجد سجلات تدقيق" compact />;
  }

  return (
    <ul className={cn("flex flex-col divide-y divide-border rounded-card border border-border", className)}>
      {ordered.map((entry) => (
        <li key={entry.id} className="flex flex-col gap-1.5 p-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <TechnicalValue value={entry.action} copyable={false} chip />
            <span className="text-foreground">{entry.actor.name}</span>
            <span className="text-muted-foreground">
              → <span className="technical-value">{entry.targetLabel ?? entry.targetId}</span>
            </span>
            <time className="ms-auto text-2xs text-muted-foreground" dateTime={entry.at}>
              {formatDateTime(entry.at, locale)}
            </time>
          </div>

          {entry.changes.length > 0 && (
            <div className="flex flex-col gap-0.5 rounded-sm bg-muted/40 p-2">
              {entry.changes.map((c) => (
                <div key={c.field} className="flex flex-wrap items-center gap-1.5">
                  <span className="technical-value text-2xs text-muted-foreground">{c.field}</span>
                  <span className="rounded-xs bg-danger-subtle px-1 text-2xs text-danger-subtle-foreground line-through">
                    {c.before ?? "∅"}
                  </span>
                  <span aria-hidden>→</span>
                  <span className="rounded-xs bg-success-subtle px-1 text-2xs text-success-subtle-foreground">
                    {c.after ?? "∅"}
                  </span>
                </div>
              ))}
            </div>
          )}

          {entry.ip && (
            <div className="flex items-center gap-1 text-2xs text-muted-foreground">
              <span>المصدر:</span>
              <TechnicalValue value={entry.ip} kind="ip" copyable={false} />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
