"use client";

import * as React from "react";
import Link from "next/link";
import { CalendarClock, MapPin, ShieldAlert, User, Wrench } from "lucide-react";
import type { Claim } from "@/domain";
import { cn } from "@/lib/utils";
import { formatDate, formatMoney } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TechnicalValue } from "@/components/primitives/technical-value";
import { DefinitionList } from "@/components/primitives/definition-list";
import { ClaimStatusBadge } from "./status-badges";
import { RiskScoreCompact } from "./risk-score";
import { useI18n } from "@/lib/i18n/provider";

interface ClaimSummaryProps {
  claim: Claim;
  vehicleLabel?: string;
  className?: string;
  /** Compact header row only (no primary-info grid). */
  headerOnly?: boolean;
}

const NETWORK_LABEL = {
  approved: { text: "شبكة معتمدة", variant: "success" as const },
  non_network: { text: "خارج الشبكة", variant: "muted" as const },
  flagged: { text: "ورشة تحت المراقبة", variant: "danger" as const },
};

/** Claim Workspace header + primary claim information. */
export function ClaimSummary({ claim, vehicleLabel, className, headerOnly }: ClaimSummaryProps) {
  const { locale } = useI18n();

  return (
    <Card className={cn("flex flex-col gap-4 p-4", className)}>
      {/* Header line */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <TechnicalValue value={claim.claimId} kind="claim_id" />
            <ClaimStatusBadge status={claim.status} />
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <User className="size-3" />
              {claim.assignedInvestigator?.name ?? "غير مُسند"}
            </span>
            {claim.submittedAt && (
              <span className="inline-flex items-center gap-1">
                <CalendarClock className="size-3" />
                {formatDate(claim.submittedAt, locale)}
              </span>
            )}
            {claim.linkedCaseId && (
              <Link
                href={`/investigations/${claim.linkedCaseId}`}
                className="inline-flex items-center gap-1 text-primary hover:underline"
              >
                <ShieldAlert className="size-3" />
                القضية المرتبطة
              </Link>
            )}
          </div>
        </div>

        <div className="flex flex-col items-end gap-1.5">
          <span className="text-2xs uppercase tracking-wide text-muted-foreground">
            مبلغ المطالبة
          </span>
          <span className="text-xl font-semibold tabular-nums">
            {formatMoney(claim.claimAmount, locale)}
          </span>
          <RiskScoreCompact value={claim.fraudRisk.value} band={claim.fraudRisk.band} />
        </div>
      </div>

      {!headerOnly && (
        <>
          <div className="h-px bg-border" />
          <DefinitionList
            columns={3}
            items={[
              {
                term: "المركبة",
                description: vehicleLabel ?? "—",
              },
              {
                term: "رقم الهيكل (VIN)",
                description: claim.vin ? (
                  <TechnicalValue value={claim.vin} kind="vin" truncate={17} />
                ) : (
                  "—"
                ),
              },
              {
                term: "رقم اللوحة",
                description: claim.plate ? (
                  <TechnicalValue value={claim.plate} kind="plate" copyable={false} />
                ) : (
                  "—"
                ),
              },
              {
                term: "حامل الوثيقة",
                description: claim.policyholder?.name ?? "—",
              },
              {
                term: "رقم الوثيقة",
                description: <TechnicalValue value={claim.policyId} kind="policy_id" />,
              },
              { term: "شركة التأمين", description: claim.insurer ?? "—" },
              {
                term: "تاريخ الحادث",
                description: claim.incidentDate ? formatDate(claim.incidentDate, locale) : "—",
              },
              {
                term: "الموقع",
                description: claim.location ? (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="size-3 text-muted-foreground" />
                    {[claim.location.address, claim.location.city].filter(Boolean).join("، ") || "—"}
                  </span>
                ) : (
                  "—"
                ),
              },
              {
                term: "الورشة",
                description: claim.repairShop ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Wrench className="size-3 text-muted-foreground" />
                    {claim.repairShop.name}
                    {claim.repairShop.network && (
                      <Badge variant={NETWORK_LABEL[claim.repairShop.network].variant}>
                        {NETWORK_LABEL[claim.repairShop.network].text}
                      </Badge>
                    )}
                  </span>
                ) : (
                  "—"
                ),
              },
            ]}
          />
        </>
      )}
    </Card>
  );
}
