"use client";

import { use } from "react";
import { ShieldCheck, ShieldX } from "lucide-react";
import { useEvidence, useEvidenceCustody, useVerifyEvidence } from "@/api/hooks";
import { PageHeader } from "@/components/primitives/page-header";
import { QueryBoundary } from "@/components/primitives/query-boundary";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EvidenceSummary, ChainOfCustodyTimeline } from "@/components/domain";
import { toast } from "@/stores/toast";

export default function EvidenceDetailPage({
  params,
}: {
  params: Promise<{ evidenceId: string }>;
}) {
  const { evidenceId } = use(params);
  const query = useEvidence(evidenceId);
  const custody = useEvidenceCustody(evidenceId);
  const verify = useVerifyEvidence();

  return (
    <QueryBoundary query={query}>
      {(evidence) => {
        const failed = evidence.integrityStatus === "failed";
        return (
          <div className="flex flex-col gap-4">
            <PageHeader
              title="تفاصيل الدليل"
              description="عرض الدليل كمُستند جنائي: البيانات الوصفية الكاملة وسلسلة الحيازة."
              actions={
                <Button
                  size="sm"
                  variant={failed ? "destructive" : "outline"}
                  disabled={verify.isPending}
                  onClick={() =>
                    verify
                      .mutateAsync(evidence.id)
                      .then((r) =>
                        r.integrityStatus === "failed"
                          ? toast.error("فشل التحقق من السلامة", "البصمة غير مطابقة")
                          : toast.success("تم التحقق من السلامة", "البصمة مطابقة"),
                      )
                      .catch((e) => toast.error("تعذّر التحقق", e?.message))
                  }
                >
                  {failed ? <ShieldX className="size-3.5" /> : <ShieldCheck className="size-3.5" />}
                  إعادة التحقق من السلامة
                </Button>
              }
            />

            {failed && (
              <div
                className="flex items-start gap-3 rounded-card border border-critical-border bg-critical-subtle/40 p-4"
                data-simulation={undefined}
              >
                <ShieldX className="mt-0.5 size-5 shrink-0 text-critical" />
                <div className="flex flex-col gap-1 text-sm">
                  <span className="font-semibold text-critical-subtle-foreground">
                    فشل التحقق من سلامة هذا الدليل
                  </span>
                  <span className="text-muted-foreground">
                    لا تُطابق البصمة المُعاد حسابها البصمة الأصلية. يجب توثيق ذلك في القضية
                    ومعاملة الدليل بحذر.
                  </span>
                </div>
              </div>
            )}

            <EvidenceSummary evidence={evidence} />

            <Card>
              <CardHeader>
                <CardTitle className="text-base">سلسلة الحيازة</CardTitle>
              </CardHeader>
              <CardContent>
                <QueryBoundary query={custody} emptyTitle="لا توجد نقاط حيازة مسجّلة">
                  {(entries) => <ChainOfCustodyTimeline entries={entries} />}
                </QueryBoundary>
              </CardContent>
            </Card>
          </div>
        );
      }}
    </QueryBoundary>
  );
}
