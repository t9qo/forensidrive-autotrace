"use client";

import * as React from "react";
import { FlaskConical, Play } from "lucide-react";
import type { ScenarioInputs, Severity } from "@/domain";
import { useRunScenario, useScenarios } from "@/api/hooks";
import { PageHeader } from "@/components/primitives/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Field } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  RiskScore,
  SimulationBanner,
  SeverityBadge,
} from "@/components/domain";
import { EmptyState } from "@/components/primitives/empty-state";
import { SCENARIO_DEFAULTS, RECOMMENDATION_META } from "@/lib/constants/scenario";
import { SEVERITY_ORDER, SEVERITY_META } from "@/lib/constants/severity";
import { toast } from "@/stores/toast";

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-2 rounded-sm border border-border px-3 py-2 text-xs">
      <span>{label}</span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

export default function ScenarioLabPage() {
  const scenarios = useScenarios();
  const run = useRunScenario();
  const [inputs, setInputs] = React.useState<ScenarioInputs>(SCENARIO_DEFAULTS);

  const scenarioId = scenarios.data?.[0]?.id ?? "scn-1";
  const patch = (p: Partial<ScenarioInputs>) => setInputs((s) => ({ ...s, ...p }));

  const onRun = () => {
    run
      .mutateAsync({ scenarioId, inputs })
      .then(() => toast.info("اكتملت المحاكاة", "النتيجة مُعلَّمة كمحاكاة"))
      .catch((e) => toast.error("تعذّر تشغيل المحاكاة", e?.message));
  };

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={
          <span className="inline-flex items-center gap-2">
            مختبر السيناريوهات
            <Badge variant="warning" className="gap-1">
              <FlaskConical className="size-3" />
              محاكاة
            </Badge>
          </span>
        }
        description="محاكاة «ماذا لو» لدرجة مخاطر الاحتيال. كل ناتج مُعلَّم بوضوح كمحاكاة ولا يُعدّ استنتاجاً تحقيقياً."
        actions={
          <Button onClick={onRun} disabled={run.isPending}>
            <Play className="size-3.5" />
            تشغيل المحاكاة
          </Button>
        }
      />

      <div className="grid items-start gap-4 lg:grid-cols-[1fr_1.1fr]">
        {/* Inputs */}
        <Card className="flex flex-col gap-3 p-4">
          <h3 className="text-sm font-semibold">المدخلات</h3>

          <Field label="مبلغ المطالبة (ريال)">
            <Input
              type="number"
              value={inputs.claimAmount.value}
              onChange={(e) =>
                patch({ claimAmount: { ...inputs.claimAmount, value: Number(e.target.value) } })
              }
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="المطالبات السابقة">
              <Input
                type="number"
                min={0}
                value={inputs.priorClaimsCount}
                onChange={(e) => patch({ priorClaimsCount: Math.max(0, Number(e.target.value)) })}
              />
            </Field>
            <Field label="نافذة المطالبات (يوم)">
              <Input
                type="number"
                min={1}
                value={inputs.priorClaimsWindowDays}
                onChange={(e) => patch({ priorClaimsWindowDays: Math.max(1, Number(e.target.value)) })}
              />
            </Field>
          </div>

          <Field label={`سرعة المركبة وقت الحادث: ${Math.round(inputs.vehicleSpeedKph)} كم/س`}>
            <input
              type="range"
              min={0}
              max={200}
              value={inputs.vehicleSpeedKph}
              onChange={(e) => patch({ vehicleSpeedKph: Number(e.target.value) })}
              className="w-full accent-[var(--color-primary)]"
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="خطورة أعلى تنبيه">
              <Select
                value={inputs.alertSeverity}
                onValueChange={(v) => patch({ alertSeverity: v as Severity })}
                options={SEVERITY_ORDER.map((s) => ({
                  value: s,
                  label: SEVERITY_META[s as Severity].labelAr,
                }))}
                className="w-full"
              />
            </Field>
            <Field label="سلامة الأدلة">
              <Select
                value={inputs.evidenceIntegrity}
                onValueChange={(v) => patch({ evidenceIntegrity: v as ScenarioInputs["evidenceIntegrity"] })}
                options={[
                  { value: "verified", label: "تم التحقق" },
                  { value: "unverified", label: "غير مُتحقَّق" },
                  { value: "pending", label: "قيد الحساب" },
                  { value: "failed", label: "فشل التحقق" },
                ]}
                className="w-full"
              />
            </Field>
          </div>

          <Field label="مدة العلاقة التأمينية (شهور)">
            <Input
              type="number"
              min={0}
              value={inputs.policyholderTenureMonths}
              onChange={(e) => patch({ policyholderTenureMonths: Math.max(0, Number(e.target.value)) })}
            />
          </Field>

          <div className="grid grid-cols-1 gap-2">
            <Toggle
              label="اتساق بيانات GPS"
              checked={inputs.gpsConsistent}
              onChange={(v) => patch({ gpsConsistent: v })}
            />
            <Toggle
              label="اشتباه انتحال إشارة GPS"
              checked={inputs.gpsSpoofingSuspected}
              onChange={(v) => patch({ gpsSpoofingSuspected: v })}
            />
            <Toggle
              label="شذوذ في بيانات التتبّع"
              checked={inputs.telematicsAnomaly}
              onChange={(v) => patch({ telematicsAnomaly: v })}
            />
            <Toggle
              label="شبكة إصلاح تحت المراقبة"
              checked={inputs.repairNetworkFlagged}
              onChange={(v) => patch({ repairNetworkFlagged: v })}
            />
          </div>
        </Card>

        {/* Output */}
        <SimulationBanner>
          {run.data ? (
            <div className="flex flex-col gap-4">
              <RiskScore score={run.data.riskScore} hideFootnote />
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-2xs uppercase tracking-wide text-muted-foreground">
                  التوصية المُحاكاة
                </span>
                <Badge variant={RECOMMENDATION_META[run.data.recommendation].tone}>
                  {RECOMMENDATION_META[run.data.recommendation].labelAr}
                </Badge>
                {typeof run.data.deltaVsBaseline === "number" && (
                  <span className="text-xs tabular-nums text-muted-foreground">
                    الفرق عن الأساس: {run.data.deltaVsBaseline > 0 ? "+" : ""}
                    {run.data.deltaVsBaseline}
                  </span>
                )}
              </div>
              <p className="prose-ar rounded-sm bg-surface/60 p-3 text-sm text-foreground/90">
                {run.data.narrative}
              </p>
              <div className="flex items-center gap-2">
                <SeverityBadge severity={inputs.alertSeverity} />
                <span className="text-2xs text-muted-foreground">
                  نموذج: {run.data.riskScore.modelVersion}
                </span>
              </div>
            </div>
          ) : (
            <EmptyState
              icon={FlaskConical}
              title="لم تُشغَّل محاكاة بعد"
              description="عدّل المدخلات ثم اضغط «تشغيل المحاكاة» لرؤية درجة المخاطر المُحاكاة والعوامل المساهمة."
              compact
            />
          )}
        </SimulationBanner>
      </div>
    </div>
  );
}
