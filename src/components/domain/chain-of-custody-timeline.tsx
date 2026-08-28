"use client";

import * as React from "react";
import {
  PackageCheck,
  Fingerprint,
  ArrowLeftRight,
  Microscope,
  Lock,
  Unlock,
  ShieldCheck,
  ShieldX,
  type LucideIcon,
} from "lucide-react";
import type { ChainOfCustodyEntry, CustodyAction } from "@/domain";
import { cn } from "@/lib/utils";
import { formatDateTime } from "@/lib/format";
import { TechnicalValue } from "@/components/primitives/technical-value";
import { useI18n } from "@/lib/i18n/provider";

const ACTION: Record<
  CustodyAction,
  { labelAr: string; icon: LucideIcon; tone: "neutral" | "good" | "bad" }
> = {
  acquired: { labelAr: "استحواذ", icon: PackageCheck, tone: "neutral" },
  hashed: { labelAr: "حساب البصمة", icon: Fingerprint, tone: "neutral" },
  transferred: { labelAr: "نقل الحيازة", icon: ArrowLeftRight, tone: "neutral" },
  analyzed: { labelAr: "تحليل", icon: Microscope, tone: "neutral" },
  sealed: { labelAr: "ختم", icon: Lock, tone: "good" },
  released: { labelAr: "فك الختم", icon: Unlock, tone: "neutral" },
  verified: { labelAr: "تحقق ناجح", icon: ShieldCheck, tone: "good" },
  integrity_check_failed: { labelAr: "فشل التحقق", icon: ShieldX, tone: "bad" },
};

const TONE_RING: Record<"neutral" | "good" | "bad", string> = {
  neutral: "bg-muted text-muted-foreground",
  good: "bg-success-subtle text-success-subtle-foreground",
  bad: "bg-critical-subtle text-critical-subtle-foreground",
};

/**
 * Chain-of-custody as an evidentiary ledger: strictly chronological, every
 * checkpoint shows the actor, the transfer parties and — where relevant — the
 * hash recomputed at that point. A failed integrity check is loud.
 */
export function ChainOfCustodyTimeline({
  entries,
  className,
}: {
  entries: ChainOfCustodyEntry[];
  className?: string;
}) {
  const { t, locale } = useI18n();
  const ordered = [...entries].sort((a, b) => +new Date(a.at) - +new Date(b.at));

  return (
    <ol className={cn("flex flex-col", className)}>
      {ordered.map((entry, i) => {
        const meta = ACTION[entry.action];
        const Icon = meta.icon;
        return (
          <li key={entry.id} className="relative flex gap-3 pb-4 last:pb-0">
            {i < ordered.length - 1 && (
              <span className="absolute inset-y-0 start-[15px] top-8 w-px bg-border" aria-hidden />
            )}
            <span
              className={cn(
                "relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full border-2 border-background",
                TONE_RING[meta.tone],
              )}
            >
              <Icon className="size-4" />
            </span>

            <div
              className={cn(
                "flex min-w-0 flex-1 flex-col gap-1 rounded-md border p-2.5",
                meta.tone === "bad" ? "border-critical-border bg-critical-subtle/40" : "border-border",
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={cn(
                    "text-sm font-medium",
                    meta.tone === "bad" ? "text-critical-subtle-foreground" : "text-foreground",
                  )}
                >
                  {meta.labelAr}
                </span>
                <time className="text-2xs text-muted-foreground" dateTime={entry.at}>
                  {formatDateTime(entry.at, locale)}
                </time>
              </div>

              <div className="text-xs text-muted-foreground">
                <span className="text-foreground">{entry.actor.name}</span>
                {(entry.fromParty || entry.toParty) && (
                  <>
                    {" — "}
                    {entry.fromParty}
                    {entry.fromParty && entry.toParty && " ← "}
                    {entry.toParty}
                  </>
                )}
                {entry.location && <> · {entry.location}</>}
              </div>

              {entry.note && <p className="text-xs text-foreground/90">{entry.note}</p>}

              {entry.hashAtCheckpoint && (
                <div className="flex items-center gap-1.5 pt-0.5 text-2xs text-muted-foreground">
                  <span>{t("custody.checkpointHash")}:</span>
                  <TechnicalValue
                    value={entry.hashAtCheckpoint}
                    kind="hash"
                    truncate={22}
                  />
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
