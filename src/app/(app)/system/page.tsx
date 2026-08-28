"use client";

import * as React from "react";
import { PageHeader } from "@/components/primitives/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TechnicalValue } from "@/components/primitives/technical-value";
import { DefinitionList } from "@/components/primitives/definition-list";
import { StatCard } from "@/components/primitives/stat-card";
import {
  CaseStatusBadge,
  ClaimStatusBadge,
  AlertStatusBadge,
  PriorityBadge,
  DispositionBadge,
  EvidenceIntegrityBadge,
  SeverityBadge,
  RiskScore,
  RiskScoreCompact,
  EntityLink,
  ActivityEvent,
  InvestigationTimeline,
  ChainOfCustodyTimeline,
  ClaimSummary,
  CaseSummary,
  EvidenceSummary,
  FindingCard,
  AuditLogList,
  NoteList,
  SimulationBanner,
  RiskBandDonut,
  TrendAreaChart,
  SeverityBar,
  CategoryBar,
} from "@/components/domain";
import { Table, TableBody, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { WazuhAlertRow, WAZUH_ALERT_COLUMNS } from "@/components/domain/wazuh-alert-row";

import { MOCK_CLAIMS } from "@/mocks/data/claims";
import { MOCK_INVESTIGATIONS, MOCK_FINDINGS } from "@/mocks/data/investigations";
import { MOCK_EVIDENCE } from "@/mocks/data/evidence";
import { MOCK_ALERTS } from "@/mocks/data/alerts";
import { MOCK_ENTITIES } from "@/mocks/data/entities";
import { MOCK_ACTIVITY, MOCK_TIMELINE, MOCK_AUDIT, MOCK_NOTES } from "@/mocks/data/activity";
import { buildDashboardSummary } from "@/mocks/data/dashboard";
import { WazuhAlertListItem } from "@/domain";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">{children}</CardContent>
    </Card>
  );
}

export default function SystemPreviewPage() {
  const claim = MOCK_CLAIMS[0]!;
  const investigation = MOCK_INVESTIGATIONS[0]!;
  const evidence = MOCK_EVIDENCE.find((e) => e.integrityStatus === "failed") ?? MOCK_EVIDENCE[0]!;
  const dash = buildDashboardSummary();
  const alertRows = MOCK_ALERTS.slice(0, 5).map((a) => WazuhAlertListItem.parse(a));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="مرجع نظام التصميم"
        description="عرض حيّ لكل مكوّن نطاقي مع بيانات وهمية — صفحة داخلية لفريق الواجهة الأمامية، وليست صفحة منتج."
      />

      <Section title="القيم التقنية (LTR داخل RTL)">
        <div className="flex flex-wrap gap-4">
          <TechnicalValue value="JT2BF22K1W0123456" kind="vin" />
          <TechnicalValue value="197.35.118.204" kind="ip" />
          <TechnicalValue value={evidence.sha256} kind="hash" truncate={24} />
          <TechnicalValue value="CASE-2026-0142" kind="case_id" />
          <TechnicalValue value="100210" kind="wazuh_rule_id" />
        </div>
      </Section>

      <Section title="الشارات الدلالية">
        <div className="flex flex-wrap gap-2">
          <CaseStatusBadge status="escalated" />
          <ClaimStatusBadge status="investigating" />
          <AlertStatusBadge status="in_investigation" />
          <PriorityBadge priority="critical" />
          <DispositionBadge disposition="fraud_confirmed" />
          <EvidenceIntegrityBadge status="verified" />
          <EvidenceIntegrityBadge status="failed" />
          <SeverityBadge severity="critical" ruleLevel={15} />
          <SeverityBadge severity="high" ruleLevel={12} />
          <SeverityBadge severity="medium" ruleLevel={9} />
          <SeverityBadge severity="low" ruleLevel={5} />
        </div>
      </Section>

      <Section title="بطاقات المؤشرات">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="المركبات المراقَبة" metric={dash.kpis.monitoredVehicles} />
          <StatCard label="المطالبات النشطة" metric={dash.kpis.activeClaims} />
          <StatCard label="التحقيقات المفتوحة" metric={dash.kpis.openInvestigations} />
          <StatCard label="التنبيهات الحرِجة" metric={dash.kpis.criticalAlerts} />
        </div>
      </Section>

      <Section title="درجة المخاطر القابلة للتفسير">
        <RiskScore score={claim.fraudRisk} />
        <div className="flex items-center gap-4">
          <span className="text-sm text-muted-foreground">النسخة المضغوطة:</span>
          <RiskScoreCompact value={claim.fraudRisk.value} band={claim.fraudRisk.band} />
        </div>
      </Section>

      <Section title="ملخّص المطالبة">
        <ClaimSummary claim={claim} vehicleLabel="Toyota Camry 2022" />
      </Section>

      <Section title="ملخّص القضية">
        <CaseSummary investigation={investigation} />
      </Section>

      <Section title="ملخّص الدليل + سلسلة الحيازة">
        <EvidenceSummary evidence={evidence} />
        <ChainOfCustodyTimeline entries={evidence.chainOfCustody} />
      </Section>

      <Section title="الجدول الزمني الجنائي">
        <InvestigationTimeline events={MOCK_TIMELINE["inv-0142"] ?? []} />
      </Section>

      <Section title="صفوف تنبيهات Wazuh">
        <Table>
          <TableHeader>
            <TableRow>
              {WAZUH_ALERT_COLUMNS.map((c) => (
                <TableHead key={c.key}>{c.labelAr}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {alertRows.map((a) => (
              <WazuhAlertRow key={a.id} alert={a} />
            ))}
          </TableBody>
        </Table>
      </Section>

      <Section title="العناصر والاستنتاجات">
        <div className="flex flex-wrap gap-4">
          {MOCK_ENTITIES.slice(0, 4).map((e) => (
            <EntityLink key={e.id} entity={e} showIdentifier />
          ))}
        </div>
        {(MOCK_FINDINGS["inv-0142"] ?? []).map((f) => (
          <FindingCard key={f.id} finding={f} />
        ))}
      </Section>

      <Section title="النشاط · الملاحظات · سجل التدقيق">
        <div className="flex flex-col gap-1">
          {MOCK_ACTIVITY.slice(0, 4).map((ev) => (
            <ActivityEvent key={ev.id} event={ev} connected />
          ))}
        </div>
        <NoteList notes={MOCK_NOTES["inv-0142"] ?? []} />
        <AuditLogList entries={MOCK_AUDIT["inv-0142"] ?? []} />
      </Section>

      <Section title="مخرجات المحاكاة">
        <SimulationBanner>
          <RiskScore
            score={{ ...claim.fraudRisk, simulated: true, modelVersion: "frd-risk-sim-2026.07" }}
            hideFootnote
          />
        </SimulationBanner>
      </Section>

      <Section title="الرسوم البيانية">
        <div className="grid gap-6 lg:grid-cols-2">
          <RiskBandDonut data={dash.fraudRiskOverview.byBand} />
          <TrendAreaChart data={dash.fraudRiskOverview.trend} />
          <SeverityBar data={{ critical: 3, high: 3, medium: 2, low: 3, info: 1 }} />
          <CategoryBar
            data={dash.fraudTypeDistribution.map((d) => ({ label: d.type, count: d.count }))}
          />
        </div>
      </Section>

      <Section title="قوائم التعريف">
        <DefinitionList
          items={[
            { term: "الحقل الأول", description: "قيمة" },
            { term: "الحقل الثاني", description: <TechnicalValue value="SA0380000000608010167519" copyable /> },
          ]}
        />
      </Section>
    </div>
  );
}
