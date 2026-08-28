"use client";

import { useDashboardSummary } from "@/api/hooks";
import { AiInvestigationAssistant } from "@/components/domain";
import { PageHeader } from "@/components/primitives/page-header";
import { QueryBoundary } from "@/components/primitives/query-boundary";

export default function AiAssistantPage() {
  const dashboard = useDashboardSummary();

  return (
    <div className="flex min-h-[calc(100dvh-6rem)] flex-col gap-4">
      <PageHeader
        title="مساعد الذكاء الاصطناعي"
        description="محادثة تحليلية لمراجعة مؤشرات المخاطر والتنبيهات والتحقيقات المفتوحة باستخدام الكتابة أو الإملاء الصوتي."
      />

      <QueryBoundary query={dashboard} className="flex min-h-0 flex-1">
        {(data) => (
          <AiInvestigationAssistant
            className="min-h-[42rem]"
            criticalAlerts={data.kpis.criticalAlerts.value}
            openInvestigations={data.kpis.openInvestigations.value}
            flaggedForReview={data.fraudRiskOverview.flaggedForReview}
            highRiskClaims={data.highRiskClaims.length}
          />
        )}
      </QueryBoundary>
    </div>
  );
}
