"use client";

import * as React from "react";
import Link from "next/link";
import {
  Building2,
  Car,
  CreditCard,
  Fingerprint,
  Mail,
  MapPin,
  Phone,
  Smartphone,
  User,
  Wrench,
  Network,
  FileText,
  type LucideIcon,
} from "lucide-react";
import type { Entity, EntityType } from "@/domain";
import { cn } from "@/lib/utils";
import { TechnicalValue } from "@/components/primitives/technical-value";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

const ENTITY_ICON: Record<EntityType, LucideIcon> = {
  person: User,
  organization: Building2,
  vehicle: Car,
  phone: Phone,
  email: Mail,
  bank_account: CreditCard,
  repair_shop: Wrench,
  address: MapPin,
  ip_address: Network,
  device: Smartphone,
  policy: FileText,
};

const TECHNICAL_KINDS: Partial<Record<EntityType, React.ComponentProps<typeof TechnicalValue>["kind"]>> = {
  vehicle: "vin",
  phone: "phone",
  email: "email",
  ip_address: "ip",
  bank_account: "generic",
  policy: "policy_id",
};

interface EntityLinkProps {
  entity: Pick<Entity, "id" | "type" | "label" | "identifier" | "riskFlags">;
  /** Show the identifier under/next to the label. */
  showIdentifier?: boolean;
  href?: string;
  className?: string;
}

/**
 * Canonical way to reference an entity (person, org, vehicle, IBAN, IP…) with a
 * consistent type icon, a risk marker, and — when the identifier is technical —
 * an LTR <TechnicalValue>.
 */
export function EntityLink({
  entity,
  showIdentifier,
  href,
  className,
}: EntityLinkProps) {
  const Icon = ENTITY_ICON[entity.type];
  const atRisk = entity.riskFlags.length > 0;
  const technicalKind = TECHNICAL_KINDS[entity.type];

  const inner = (
    <span className={cn("inline-flex min-w-0 items-center gap-1.5", className)}>
      <span
        className={cn(
          "flex size-5 shrink-0 items-center justify-center rounded-xs",
          atRisk ? "bg-danger-subtle text-danger-subtle-foreground" : "bg-muted text-muted-foreground",
        )}
      >
        <Icon className="size-3" />
      </span>
      <span className="truncate font-medium text-foreground">{entity.label}</span>
      {showIdentifier && entity.identifier && (
        <span className="truncate text-xs text-muted-foreground">
          {technicalKind ? (
            <TechnicalValue value={entity.identifier} kind={technicalKind} copyable={false} truncate={22} />
          ) : (
            entity.identifier
          )}
        </span>
      )}
      {atRisk && (
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="inline-flex shrink-0">
              <Fingerprint className="size-3 text-danger" />
            </span>
          </TooltipTrigger>
          <TooltipContent>
            {entity.riskFlags.length} مؤشر مخاطر مرتبط بهذا العنصر
          </TooltipContent>
        </Tooltip>
      )}
    </span>
  );

  const to = href ?? `/entities/${entity.id}`;
  return (
    <Link href={to} className="inline-flex max-w-full hover:underline">
      {inner}
    </Link>
  );
}
