"use client";

import * as React from "react";
import Link from "next/link";
import {
  Flag,
  Search,
  MessageSquare,
  CircleAlert,
  Gauge,
  Banknote,
  Radio,
  FolderLock,
  UserCog,
  FileText,
  Server,
  Car,
  type LucideIcon,
} from "lucide-react";
import type {
  TimelineEvent,
  TimelineEventCategory,
} from "@/domain";
import { cn } from "@/lib/utils";
import { formatDateTime, formatRelativeTime } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { TechnicalValue } from "@/components/primitives/technical-value";
import { EmptyState } from "@/components/primitives/empty-state";
import { useI18n } from "@/lib/i18n/provider";

const CATEGORY: Record<
  TimelineEventCategory,
  { labelAr: string; icon: LucideIcon; dot: string }
> = {
  incident: { labelAr: "الحادث", icon: Car, dot: "bg-danger" },
  telematics: { labelAr: "تتبّع المركبة", icon: Gauge, dot: "bg-info" },
  financial: { labelAr: "مالي", icon: Banknote, dot: "bg-warning" },
  communication: { labelAr: "اتصالات", icon: Radio, dot: "bg-chart-5" },
  security_alert: { labelAr: "تنبيه أمني", icon: CircleAlert, dot: "bg-critical" },
  evidence: { labelAr: "دليل", icon: FolderLock, dot: "bg-chart-6" },
  investigator_action: { labelAr: "إجراء تحقيق", icon: UserCog, dot: "bg-primary" },
  policy: { labelAr: "الوثيقة", icon: FileText, dot: "bg-muted-foreground" },
  system: { labelAr: "النظام", icon: Server, dot: "bg-muted-foreground" },
};

/* --- Side inspector ---------------------------------------------------- */

function LinkedChips({ ids, base }: { ids: string[]; base: string }) {
  if (ids.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {ids.map((id) => (
        <Link key={id} href={`${base}/${id}`}>
          <Badge variant="outline" className="hover:border-primary hover:text-primary">
            <span className="technical-value">{id}</span>
          </Badge>
        </Link>
      ))}
    </div>
  );
}

function TimelineEventInspector({
  event,
  onClose,
}: {
  event: TimelineEvent | null;
  onClose: () => void;
}) {
  const { t, locale } = useI18n();
  const open = Boolean(event);

  return (
    <Sheet open={open} onOpenChange={(v) => !v && onClose()}>
      <SheetContent side="inspector" className="gap-0 p-0">
        {event && (
          <>
            <SheetHeader>
              <div className="flex items-center gap-2">
                <span className={cn("size-2 rounded-full", CATEGORY[event.category].dot)} />
                <SheetTitle>{event.title}</SheetTitle>
              </div>
              <SheetDescription>
                {formatDateTime(event.at, locale)} · {event.sourceLabel}
              </SheetDescription>
            </SheetHeader>

            <ScrollArea className="flex-1">
              <div className="flex flex-col gap-5 p-4">
                {event.description && (
                  <p className="prose-ar text-sm text-foreground">{event.description}</p>
                )}

                {Object.keys(event.fields).length > 0 && (
                  <section className="flex flex-col gap-2">
                    <h4 className="text-2xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {t("timeline.fields")}
                    </h4>
                    <dl className="overflow-hidden rounded-sm border border-border text-sm">
                      {Object.entries(event.fields).map(([k, v], i) => (
                        <div
                          key={k}
                          className={cn(
                            "grid grid-cols-[10rem_1fr] gap-2 px-3 py-1.5",
                            i % 2 === 1 && "bg-muted/40",
                          )}
                        >
                          <dt className="technical-value text-2xs text-muted-foreground">{k}</dt>
                          <dd className="min-w-0">
                            <TechnicalValue value={v} copyable={false} truncate={40} />
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </section>
                )}

                {(event.linkedEvidenceIds.length > 0 ||
                  event.linkedAlertIds.length > 0 ||
                  event.linkedEntityIds.length > 0) && (
                  <section className="flex flex-col gap-3">
                    <h4 className="text-2xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {t("timeline.linked")}
                    </h4>
                    <LinkedChips ids={event.linkedEvidenceIds} base="/evidence" />
                    <LinkedChips ids={event.linkedAlertIds} base="/alerts" />
                    <LinkedChips ids={event.linkedEntityIds} base="/entities" />
                  </section>
                )}

                <section className="flex flex-col gap-2">
                  <h4 className="text-2xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {t("timeline.addComment")}
                  </h4>
                  {event.annotations.comments.length > 0 ? (
                    <ul className="flex flex-col gap-2">
                      {event.annotations.comments.map((c) => (
                        <li key={c.id} className="rounded-sm border border-border bg-muted/30 p-2 text-sm">
                          <div className="mb-0.5 flex items-center gap-1.5 text-2xs text-muted-foreground">
                            <MessageSquare className="size-3" />
                            {c.author.name} · {formatRelativeTime(c.at, locale)}
                          </div>
                          {c.body}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-muted-foreground">لا توجد تعليقات.</p>
                  )}
                </section>
              </div>
            </ScrollArea>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

/* --- Timeline -------------------------------------------------------- */

interface InvestigationTimelineProps {
  events: TimelineEvent[];
  className?: string;
}

export function InvestigationTimeline({ events, className }: InvestigationTimelineProps) {
  const { locale } = useI18n();
  const [selected, setSelected] = React.useState<TimelineEvent | null>(null);
  const [query, setQuery] = React.useState("");
  const [flaggedOnly, setFlaggedOnly] = React.useState(false);
  const [categories, setCategories] = React.useState<Set<TimelineEventCategory>>(new Set());

  const activeCategories = React.useMemo(
    () => Array.from(new Set(events.map((e) => e.category))),
    [events],
  );

  const filtered = React.useMemo(() => {
    const needle = query.trim().toLowerCase();
    return [...events]
      .sort((a, b) => +new Date(b.at) - +new Date(a.at))
      .filter((e) => {
        if (flaggedOnly && !e.annotations.flagged) return false;
        if (categories.size > 0 && !categories.has(e.category)) return false;
        if (!needle) return true;
        return (
          e.title.toLowerCase().includes(needle) ||
          (e.description ?? "").toLowerCase().includes(needle) ||
          Object.values(e.fields).some((v) => v.toLowerCase().includes(needle))
        );
      });
  }, [events, query, flaggedOnly, categories]);

  function toggleCategory(cat: TimelineEventCategory) {
    setCategories((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
  }

  return (
    <div className={cn("flex flex-col gap-4", className)}>
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[12rem] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute inset-y-0 start-2.5 my-auto size-4 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="بحث في الأحداث والحقول…"
              className="ps-8"
            />
          </div>
          <Button
            variant={flaggedOnly ? "default" : "outline"}
            size="sm"
            onClick={() => setFlaggedOnly((v) => !v)}
          >
            <Flag className="size-3.5" />
            المُعلَّمة فقط
          </Button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {activeCategories.map((cat) => {
            const meta = CATEGORY[cat];
            const active = categories.has(cat);
            return (
              <button
                key={cat}
                type="button"
                onClick={() => toggleCategory(cat)}
                className={cn(
                  "inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 text-2xs font-medium transition-colors",
                  active
                    ? "border-primary bg-accent text-accent-foreground"
                    : "border-border text-muted-foreground hover:text-foreground",
                )}
              >
                <span className={cn("size-1.5 rounded-full", meta.dot)} />
                {meta.labelAr}
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="لا توجد أحداث مطابقة" compact />
      ) : (
        <ol className="relative flex flex-col">
          {filtered.map((event, i) => {
            const meta = CATEGORY[event.category];
            const Icon = meta.icon;
            return (
              <li key={event.id} className="relative flex gap-3 pb-4">
                {i < filtered.length - 1 && (
                  <span className="absolute inset-y-0 start-[13px] top-6 w-px bg-border" aria-hidden />
                )}
                <span
                  className={cn(
                    "relative z-10 mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full border-2 border-background",
                    meta.dot,
                  )}
                >
                  <Icon className="size-3.5 text-white" />
                </span>

                <button
                  type="button"
                  onClick={() => setSelected(event)}
                  className="group flex min-w-0 flex-1 flex-col gap-1 rounded-md border border-transparent px-2 py-1.5 text-start transition-colors hover:border-border hover:bg-muted/40"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-foreground group-hover:text-primary">
                      {event.title}
                    </span>
                    {event.annotations.flagged && (
                      <Flag className="size-3 text-danger" />
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-2xs text-muted-foreground">
                    <time dateTime={event.at}>{formatDateTime(event.at, locale)}</time>
                    <span aria-hidden>·</span>
                    <span>{event.sourceLabel}</span>
                    <Badge variant="muted" className="ms-1">{meta.labelAr}</Badge>
                    {event.annotations.tags.map((tag) => (
                      <Badge key={tag} variant="outline">{tag}</Badge>
                    ))}
                    {event.annotations.comments.length > 0 && (
                      <span className="inline-flex items-center gap-0.5">
                        <MessageSquare className="size-3" />
                        {event.annotations.comments.length}
                      </span>
                    )}
                  </div>
                </button>
              </li>
            );
          })}
        </ol>
      )}

      <TimelineEventInspector event={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
