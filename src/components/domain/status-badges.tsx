import * as React from "react";
import {
  ShieldCheck,
  ShieldAlert,
  ShieldX,
  Clock,
  type LucideIcon,
} from "lucide-react";
import type {
  AlertStatus,
  CaseDisposition,
  CaseStatus,
  CaseTaskStatus,
  ClaimStatus,
  IntegrityStatus,
  Priority,
} from "@/domain";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  ALERT_STATUS_META,
  CASE_STATUS_META,
  CLAIM_STATUS_META,
  DISPOSITION_META,
  INTEGRITY_STATUS_META,
  PRIORITY_META,
  TASK_STATUS_META,
  type StatusMeta,
  type StatusTone,
} from "@/lib/constants/status";
import { useI18n } from "@/lib/i18n/provider";

type BadgeTone = React.ComponentProps<typeof Badge>["variant"];

const TONE_TO_VARIANT: Record<StatusTone, BadgeTone> = {
  success: "success",
  warning: "warning",
  danger: "danger",
  critical: "critical",
  info: "info",
  muted: "muted",
};

interface StatusBadgeProps {
  meta: StatusMeta;
  icon?: LucideIcon;
  withDot?: boolean;
  className?: string;
}

/** Base badge — every domain status badge composes this. */
export function StatusBadge({ meta, icon: Icon, withDot, className }: StatusBadgeProps) {
  const { locale } = useI18n();
  return (
    <Badge variant={TONE_TO_VARIANT[meta.tone]} className={cn("gap-1", className)}>
      {withDot && (
        <span
          className={cn("size-1.5 rounded-full", {
            "bg-success": meta.tone === "success",
            "bg-warning": meta.tone === "warning",
            "bg-danger": meta.tone === "danger",
            "bg-critical": meta.tone === "critical",
            "bg-info": meta.tone === "info",
            "bg-muted-foreground/60": meta.tone === "muted",
          })}
        />
      )}
      {Icon && <Icon className="size-3" />}
      {locale === "ar" ? meta.labelAr : meta.labelEn}
    </Badge>
  );
}

export const CaseStatusBadge = ({ status, ...rest }: { status: CaseStatus } & Omit<StatusBadgeProps, "meta">) => (
  <StatusBadge meta={CASE_STATUS_META[status]} withDot {...rest} />
);

export const ClaimStatusBadge = ({ status, ...rest }: { status: ClaimStatus } & Omit<StatusBadgeProps, "meta">) => (
  <StatusBadge meta={CLAIM_STATUS_META[status]} withDot {...rest} />
);

export const AlertStatusBadge = ({ status, ...rest }: { status: AlertStatus } & Omit<StatusBadgeProps, "meta">) => (
  <StatusBadge meta={ALERT_STATUS_META[status]} {...rest} />
);

export const PriorityBadge = ({ priority, ...rest }: { priority: Priority } & Omit<StatusBadgeProps, "meta">) => (
  <StatusBadge meta={PRIORITY_META[priority]} withDot {...rest} />
);

export const DispositionBadge = ({ disposition, ...rest }: { disposition: CaseDisposition } & Omit<StatusBadgeProps, "meta">) => (
  <StatusBadge meta={DISPOSITION_META[disposition]} {...rest} />
);

export const TaskStatusBadge = ({ status, ...rest }: { status: CaseTaskStatus } & Omit<StatusBadgeProps, "meta">) => (
  <StatusBadge meta={TASK_STATUS_META[status]} {...rest} />
);

const INTEGRITY_ICON: Record<IntegrityStatus, LucideIcon> = {
  verified: ShieldCheck,
  unverified: ShieldAlert,
  failed: ShieldX,
  pending: Clock,
};

export function EvidenceIntegrityBadge({
  status,
  className,
}: {
  status: IntegrityStatus;
  className?: string;
}) {
  return (
    <StatusBadge
      meta={INTEGRITY_STATUS_META[status]}
      icon={INTEGRITY_ICON[status]}
      className={className}
    />
  );
}
