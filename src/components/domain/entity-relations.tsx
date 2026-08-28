"use client";

import * as React from "react";
import type { Entity, EntityGraph, EntityRelation } from "@/domain";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { EntityLink } from "./entity-link";
import { EmptyState } from "@/components/primitives/empty-state";

const RELATION_AR: Record<EntityRelation, string> = {
  owns: "يملك",
  insured_by: "مؤمَّن لدى",
  repaired_by: "يُصلَح لدى",
  employed_by: "يعمل لدى",
  related_to: "مرتبط بـ",
  transacted_with: "تعامل مالي مع",
  co_claimant: "مُطالِب مشارك",
  shares_address: "يشترك في العنوان مع",
  shares_device: "يشترك في الجهاز مع",
};

/**
 * Entities tab surface: a grid of linked entities plus the relationship list.
 * A full force-directed graph is deferred; the relationship list carries the
 * same information for triage and is print-friendly.
 */
export function EntityRelations({
  entities,
  graph,
  className,
}: {
  entities: Entity[];
  graph?: EntityGraph;
  className?: string;
}) {
  if (entities.length === 0 && !graph?.nodes.length) {
    return <EmptyState title="لا توجد عناصر مرتبطة" compact className={className} />;
  }

  const nodes = graph?.nodes.length ? graph.nodes : entities;
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const edges = (graph?.edges ?? []).filter((e) => byId.has(e.fromEntityId) && byId.has(e.toEntityId));

  return (
    <div className={cn("flex flex-col gap-4", className)}>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {nodes.map((entity) => (
          <Card key={entity.id} className="flex flex-col gap-1.5 p-3">
            <EntityLink entity={entity} showIdentifier />
            {entity.riskFlags.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {entity.riskFlags.map((flag) => (
                  <span
                    key={flag}
                    className="rounded-sm bg-danger-subtle px-1.5 py-0.5 text-2xs text-danger-subtle-foreground"
                  >
                    {flag}
                  </span>
                ))}
              </div>
            )}
            <div className="flex gap-3 text-2xs text-muted-foreground">
              {entity.linkedClaimIds.length > 0 && <span>{entity.linkedClaimIds.length} مطالبة</span>}
              {entity.linkedCaseIds.length > 0 && <span>{entity.linkedCaseIds.length} قضية</span>}
              {entity.linkedAlertIds.length > 0 && <span>{entity.linkedAlertIds.length} تنبيه</span>}
            </div>
          </Card>
        ))}
      </div>

      {edges.length > 0 && (
        <Card className="flex flex-col divide-y divide-border/70 p-0">
          <div className="px-3 py-2 text-2xs font-semibold uppercase tracking-wide text-muted-foreground">
            العلاقات
          </div>
          {edges.map((edge) => (
            <div key={edge.id} className="flex flex-wrap items-center gap-2 px-3 py-2 text-sm">
              <EntityLink entity={byId.get(edge.fromEntityId)!} />
              <span className="text-2xs text-muted-foreground">{RELATION_AR[edge.relation]}</span>
              <EntityLink entity={byId.get(edge.toEntityId)!} />
              {typeof edge.strength === "number" && edge.strength >= 0.7 && (
                <span className="ms-auto rounded-sm bg-warning-subtle px-1.5 py-0.5 text-2xs text-warning-subtle-foreground">
                  ارتباط قوي
                </span>
              )}
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
