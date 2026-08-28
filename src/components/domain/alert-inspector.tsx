"use client";

import * as React from "react";
import Link from "next/link";
import { Link2 } from "lucide-react";
import type { WazuhAlert } from "@/domain";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { TechnicalValue } from "@/components/primitives/technical-value";
import { DefinitionList } from "@/components/primitives/definition-list";
import { SeverityBadge } from "./severity-badge";
import { AlertStatusBadge } from "./status-badges";
import { formatDateTime } from "@/lib/format";
import { useI18n } from "@/lib/i18n/provider";

/**
 * Operational alert inspector: normalized fields, raw event JSON, MITRE, and the
 * link-to-case action. Opened from the alerts table or a `?selected=` deep link.
 */
export function AlertInspector({
  alert,
  onClose,
  onLinkToCase,
}: {
  alert: WazuhAlert | null | undefined;
  onClose: () => void;
  onLinkToCase?: (alert: WazuhAlert) => void;
}) {
  const { locale } = useI18n();
  const raw = React.useMemo(() => {
    if (!alert) return "";
    if (alert.fullLog) {
      try {
        return JSON.stringify(JSON.parse(alert.fullLog), null, 2);
      } catch {
        return alert.fullLog;
      }
    }
    return JSON.stringify(
      {
        rule: { id: alert.ruleId, level: alert.ruleLevel, description: alert.ruleDescription, groups: alert.ruleGroups },
        agent: alert.agent,
        location: alert.location,
        timestamp: alert.timestamp,
        ...(alert.rawMetadata ? { data: alert.rawMetadata } : {}),
      },
      null,
      2,
    );
  }, [alert]);

  return (
    <Sheet open={Boolean(alert)} onOpenChange={(v) => !v && onClose()}>
      <SheetContent side="inspector" className="gap-0 p-0">
        {alert && (
          <>
            <SheetHeader>
              <div className="flex flex-wrap items-center gap-2">
                <SeverityBadge severity={alert.severity} ruleLevel={alert.ruleLevel} />
                <AlertStatusBadge status={alert.status} />
              </div>
              <SheetTitle className="mt-1">{alert.ruleDescription}</SheetTitle>
              <SheetDescription>
                <TechnicalValue value={alert.ruleId} kind="wazuh_rule_id" copyable /> ·{" "}
                {formatDateTime(alert.timestamp, locale)}
              </SheetDescription>
            </SheetHeader>

            <ScrollArea className="flex-1">
              <div className="flex flex-col gap-5 p-4">
                <DefinitionList
                  columns={2}
                  items={[
                    {
                      term: "الوكيل",
                      description: <TechnicalValue value={`${alert.agent.name} (${alert.agent.id})`} copyable={false} />,
                    },
                    ...(alert.agent.ip
                      ? [{ term: "عنوان IP", description: <TechnicalValue value={alert.agent.ip} kind="ip" /> }]
                      : []),
                    ...(alert.assetLabel
                      ? [
                          {
                            term: "الأصل",
                            description: (
                              <span dir="auto" className="[unicode-bidi:isolate]">
                                {alert.assetLabel}
                              </span>
                            ),
                          },
                        ]
                      : []),
                    ...(alert.location
                      ? [{ term: "الموقع", description: <TechnicalValue value={alert.location} copyable={false} truncate={40} /> }]
                      : []),
                    ...(alert.decoder ? [{ term: "المُفكِّك", description: alert.decoder }] : []),
                    ...(alert.normalizerVersion
                      ? [{ term: "إصدار التطبيع", description: <TechnicalValue value={alert.normalizerVersion} copyable={false} /> }]
                      : []),
                  ]}
                />

                {alert.ruleGroups.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {alert.ruleGroups.map((g) => (
                      <Badge key={g} variant="outline">{g}</Badge>
                    ))}
                  </div>
                )}

                {alert.mitre && (alert.mitre.tactics.length > 0 || alert.mitre.techniques.length > 0) && (
                  <section className="flex flex-col gap-2">
                    <h4 className="text-2xs font-semibold uppercase tracking-wide text-muted-foreground">
                      MITRE ATT&CK
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {alert.mitre.tactics.map((t) => (
                        <Badge key={t} variant="warning">{t}</Badge>
                      ))}
                      {alert.mitre.techniques.map((t) => (
                        <Badge key={t.id} variant="outline">
                          <span className="technical-value">{t.id}</span> {t.name}
                        </Badge>
                      ))}
                    </div>
                  </section>
                )}

                <section className="flex flex-col gap-2">
                  <h4 className="text-2xs font-semibold uppercase tracking-wide text-muted-foreground">
                    الحدث الخام
                  </h4>
                  <pre
                    dir="ltr"
                    className="technical-value max-h-72 overflow-auto rounded-sm border border-border bg-surface-sunken p-3 text-2xs leading-relaxed scrollbar-thin"
                  >
                    {raw}
                  </pre>
                </section>
              </div>
            </ScrollArea>

            <div className="flex items-center gap-2 border-t border-border p-4">
              {alert.linkedCaseId ? (
                <Button asChild variant="outline" size="sm">
                  <Link href={`/investigations/${alert.linkedCaseId}`}>
                    <Link2 className="size-3.5" />
                    القضية المرتبطة
                  </Link>
                </Button>
              ) : (
                onLinkToCase && (
                  <Button size="sm" onClick={() => onLinkToCase(alert)}>
                    <Link2 className="size-3.5" />
                    ربط بقضية
                  </Button>
                )
              )}
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
