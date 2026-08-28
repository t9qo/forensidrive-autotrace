"use client";

import * as React from "react";
import Link from "next/link";
import {
  FileText,
  FolderSearch,
  FolderLock,
  ShieldAlert,
  Flag,
  MessageSquare,
  Link2,
  FileBarChart,
  Car,
  type LucideIcon,
} from "lucide-react";
import type { ActivityEvent as ActivityEventType, ActivityObjectType } from "@/domain";
import { cn } from "@/lib/utils";
import { formatRelativeTime } from "@/lib/format";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { SeverityDot } from "./severity-badge";
import { useI18n } from "@/lib/i18n/provider";

const OBJECT_ICON: Record<ActivityObjectType, LucideIcon> = {
  claim: FileText,
  case: FolderSearch,
  evidence: FolderLock,
  alert: ShieldAlert,
  finding: Flag,
  note: MessageSquare,
  entity: Link2,
  report: FileBarChart,
  vehicle: Car,
};

const OBJECT_HREF: Partial<Record<ActivityObjectType, (id: string) => string>> = {
  claim: (id) => `/claims/${id}`,
  case: (id) => `/investigations/${id}`,
  evidence: (id) => `/evidence/${id}`,
  alert: (id) => `/alerts/${id}`,
  vehicle: (id) => `/vehicles/${id}`,
};

function initials(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join("");
}

interface ActivityEventProps {
  event: ActivityEventType;
  /** Timeline mode draws the connector rail. */
  connected?: boolean;
  className?: string;
}

/** One item in the "Recent Investigation Activity" feed / case activity rail. */
export function ActivityEvent({ event, connected, className }: ActivityEventProps) {
  const { locale } = useI18n();
  const Icon = OBJECT_ICON[event.objectType];
  const href = OBJECT_HREF[event.objectType]?.(event.objectId);

  return (
    <div className={cn("relative flex gap-3", connected && "pb-4", className)}>
      {connected && (
        <span className="absolute inset-y-0 start-[15px] w-px bg-border" aria-hidden />
      )}

      <div className="relative z-10 shrink-0">
        <Avatar className="size-8 ring-2 ring-background">
          <AvatarFallback>{initials(event.actor.name)}</AvatarFallback>
        </Avatar>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-0.5 pt-0.5">
        <p className="text-sm leading-snug text-foreground">
          <span className="font-medium">{event.actor.name}</span>{" "}
          <span className="text-muted-foreground">{event.summary}</span>
        </p>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-2xs text-muted-foreground">
          {event.severity && <SeverityDot severity={event.severity} />}
          <span className="inline-flex items-center gap-1">
            <Icon className="size-3" />
            {href ? (
              <Link href={href} className="technical-value hover:text-primary hover:underline">
                {event.objectLabel}
              </Link>
            ) : (
              <span className="technical-value">{event.objectLabel}</span>
            )}
          </span>
          <span aria-hidden>·</span>
          <time dateTime={event.at}>{formatRelativeTime(event.at, locale)}</time>
        </div>
      </div>
    </div>
  );
}
