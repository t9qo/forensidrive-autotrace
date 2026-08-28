"use client";

import * as React from "react";
import { FlaskConical } from "lucide-react";
import type { Investigation, Severity } from "@/domain";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Field } from "@/components/ui/label";
import { TechnicalValue } from "@/components/primitives/technical-value";
import { SeverityBadge } from "./severity-badge";
import { CASE_STATUS_META, CASE_TRANSITIONS } from "@/lib/constants/status";
import { SEVERITY_META, SEVERITY_ORDER } from "@/lib/constants/severity";
import { useUsers, useAlerts, useInvestigations } from "@/api/hooks";
import { toast } from "@/stores/toast";

type Busy = { isPending: boolean };

function useDialogSubmit(onClose: () => void) {
  return React.useCallback(
    async (fn: () => Promise<unknown>, ok: string) => {
      try {
        await fn();
        toast.success(ok);
        onClose();
      } catch (e) {
        toast.error("تعذّر إتمام العملية", e instanceof Error ? e.message : undefined);
      }
    },
    [onClose],
  );
}

/* --- Assign investigator (claim) --------------------------------- */

export function AssignInvestigatorDialog({
  open,
  onOpenChange,
  onSubmit,
  mutation,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSubmit: (investigatorId: string) => Promise<unknown>;
  mutation: Busy;
}) {
  const { data } = useUsers({ pageSize: 100 });
  const [value, setValue] = React.useState("");
  const submit = useDialogSubmit(() => onOpenChange(false));
  const options = (data?.items ?? [])
    .filter((u) => ["investigator", "supervisor"].includes(u.role))
    .map((u) => ({ value: u.id, label: `${u.name} — ${u.team ?? ""}` }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>إسناد محقق</DialogTitle>
          <DialogDescription>اختر محققاً لتولّي هذه المطالبة.</DialogDescription>
        </DialogHeader>
        <Field label="المحقق">
          <Select
            value={value}
            onValueChange={setValue}
            placeholder="اختر محققاً"
            options={options}
            className="w-full"
          />
        </Field>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>إلغاء</Button>
          <Button
            disabled={!value || mutation.isPending}
            onClick={() => submit(() => onSubmit(value), "تم إسناد المحقق")}
          >
            إسناد
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* --- Open investigation (from claim) ---------------------------- */

export function OpenInvestigationDialog({
  open,
  onOpenChange,
  claimId,
  onSubmit,
  mutation,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  claimId: string;
  onSubmit: (input: { title: string; priority: string; ownerId: string }) => Promise<unknown>;
  mutation: Busy;
}) {
  const { data } = useUsers({ pageSize: 100 });
  const [title, setTitle] = React.useState(`تحقيق في المطالبة ${claimId}`);
  const [priority, setPriority] = React.useState("high");
  const [ownerId, setOwnerId] = React.useState("");
  const submit = useDialogSubmit(() => onOpenChange(false));
  const owners = (data?.items ?? []).map((u) => ({ value: u.id, label: u.name }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>فتح تحقيق</DialogTitle>
          <DialogDescription>ينشئ قضية تحقيق مرتبطة بهذه المطالبة.</DialogDescription>
        </DialogHeader>
        <Field label="عنوان القضية">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="الأولوية">
            <Select
              value={priority}
              onValueChange={setPriority}
              options={[
                { value: "low", label: "منخفضة" },
                { value: "medium", label: "متوسطة" },
                { value: "high", label: "عالية" },
                { value: "critical", label: "حرِجة" },
              ]}
              className="w-full"
            />
          </Field>
          <Field label="المحقق الرئيسي">
            <Select value={ownerId} onValueChange={setOwnerId} placeholder="اختر" options={owners} className="w-full" />
          </Field>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>إلغاء</Button>
          <Button
            disabled={title.length < 3 || !ownerId || mutation.isPending}
            onClick={() => submit(() => onSubmit({ title, priority, ownerId }), "تم فتح القضية")}
          >
            فتح القضية
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* --- Change status (investigation transition) ------------------ */

export function ChangeStatusDialog({
  open,
  onOpenChange,
  investigation,
  onSubmit,
  mutation,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  investigation: Investigation;
  onSubmit: (input: { toStatus: string; reason: string; disposition?: string }) => Promise<unknown>;
  mutation: Busy;
}) {
  const targets = CASE_TRANSITIONS[investigation.status];
  const [toStatus, setToStatus] = React.useState(targets[0] ?? "");
  const [reason, setReason] = React.useState("");
  const [disposition, setDisposition] = React.useState("");
  const submit = useDialogSubmit(() => onOpenChange(false));
  const needsDisposition = toStatus === "closed";

  React.useEffect(() => {
    if (open) setToStatus(CASE_TRANSITIONS[investigation.status][0] ?? "");
  }, [open, investigation.status]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>تغيير حالة القضية</DialogTitle>
          <DialogDescription>
            الحالة الحالية: {CASE_STATUS_META[investigation.status].labelAr}
          </DialogDescription>
        </DialogHeader>
        {targets.length === 0 ? (
          <p className="text-sm text-muted-foreground">لا توجد انتقالات متاحة من هذه الحالة.</p>
        ) : (
          <>
            <Field label="الحالة الجديدة">
              <Select
                value={toStatus}
                onValueChange={setToStatus}
                options={targets.map((s) => ({ value: s, label: CASE_STATUS_META[s].labelAr }))}
                className="w-full"
              />
            </Field>
            {needsDisposition && (
              <Field label="نتيجة القضية" hint="مطلوبة عند الإغلاق">
                <Select
                  value={disposition}
                  onValueChange={setDisposition}
                  placeholder="اختر النتيجة"
                  options={[
                    { value: "fraud_confirmed", label: "احتيال مؤكَّد" },
                    { value: "fraud_suspected", label: "اشتباه احتيال" },
                    { value: "no_fraud", label: "لا يوجد احتيال" },
                    { value: "inconclusive", label: "غير حاسمة" },
                  ]}
                  className="w-full"
                />
              </Field>
            )}
            <Field label="السبب">
              <Textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="مبرّر تغيير الحالة (يُسجَّل في سجل التدقيق)"
              />
            </Field>
          </>
        )}
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>إلغاء</Button>
          <Button
            disabled={
              targets.length === 0 ||
              reason.trim().length < 3 ||
              (needsDisposition && !disposition) ||
              mutation.isPending
            }
            onClick={() =>
              submit(
                () =>
                  onSubmit({
                    toStatus,
                    reason,
                    ...(needsDisposition ? { disposition } : {}),
                  }),
                "تم تغيير حالة القضية",
              )
            }
          >
            تطبيق
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* --- Add finding --------------------------------------------- */

export function AddFindingDialog({
  open,
  onOpenChange,
  onSubmit,
  mutation,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSubmit: (input: { title: string; description: string; severity: string; confidence: string }) => Promise<unknown>;
  mutation: Busy;
}) {
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [severity, setSeverity] = React.useState<Severity>("medium");
  const [confidence, setConfidence] = React.useState("medium");
  const submit = useDialogSubmit(() => {
    onOpenChange(false);
    setTitle("");
    setDescription("");
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>إضافة استنتاج</DialogTitle>
          <DialogDescription>استنتاج تحقيقي مؤكَّد — ليس محاكاة.</DialogDescription>
        </DialogHeader>
        <Field label="العنوان">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field label="الوصف">
          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} className="min-h-[120px]" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="الخطورة">
            <Select
              value={severity}
              onValueChange={(v) => setSeverity(v as Severity)}
              options={SEVERITY_ORDER.map((s) => ({ value: s, label: SEVERITY_META[s as Severity].labelAr }))}
              className="w-full"
            />
          </Field>
          <Field label="مستوى الثقة">
            <Select
              value={confidence}
              onValueChange={setConfidence}
              options={[
                { value: "low", label: "منخفضة" },
                { value: "medium", label: "متوسطة" },
                { value: "high", label: "عالية" },
              ]}
              className="w-full"
            />
          </Field>
        </div>
        <div className="flex items-center gap-1.5 text-2xs">
          <SeverityBadge severity={severity} />
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>إلغاء</Button>
          <Button
            disabled={title.length < 3 || description.length < 3 || mutation.isPending}
            onClick={() => submit(() => onSubmit({ title, description, severity, confidence }), "تمت إضافة الاستنتاج")}
          >
            إضافة
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* --- Add note --------------------------------------------- */

export function AddNoteDialog({
  open,
  onOpenChange,
  onSubmit,
  mutation,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSubmit: (input: { body: string; pinned: boolean }) => Promise<unknown>;
  mutation: Busy;
}) {
  const [body, setBody] = React.useState("");
  const [pinned, setPinned] = React.useState(false);
  const submit = useDialogSubmit(() => {
    onOpenChange(false);
    setBody("");
    setPinned(false);
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>إضافة ملاحظة</DialogTitle>
        </DialogHeader>
        <Field label="الملاحظة">
          <Textarea value={body} onChange={(e) => setBody(e.target.value)} className="min-h-[140px]" />
        </Field>
        <label className="flex items-center gap-2 text-xs">
          <input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} />
          تثبيت في أعلى القائمة
        </label>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>إلغاء</Button>
          <Button
            disabled={body.trim().length < 2 || mutation.isPending}
            onClick={() => submit(() => onSubmit({ body, pinned }), "تمت إضافة الملاحظة")}
          >
            إضافة
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* --- Assign analyst (investigation member) --------------- */

export function AssignAnalystDialog({
  open,
  onOpenChange,
  onSubmit,
  mutation,
  memberIds,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSubmit: (userId: string) => Promise<unknown>;
  mutation: Busy;
  memberIds: string[];
}) {
  const { data } = useUsers({ pageSize: 100 });
  const [value, setValue] = React.useState("");
  const submit = useDialogSubmit(() => onOpenChange(false));
  const options = (data?.items ?? [])
    .filter((u) => !memberIds.includes(u.id))
    .map((u) => ({ value: u.id, label: `${u.name} — ${u.team ?? ""}` }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>إسناد محلل</DialogTitle>
          <DialogDescription>إضافة عضو إلى فريق القضية.</DialogDescription>
        </DialogHeader>
        <Field label="المحلل">
          <Select value={value} onValueChange={setValue} placeholder="اختر" options={options} className="w-full" />
        </Field>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>إلغاء</Button>
          <Button
            disabled={!value || mutation.isPending}
            onClick={() => submit(() => onSubmit(value), "تمت إضافة المحلل")}
          >
            إسناد
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* --- Link alert ----------------------------------------- */

export function LinkAlertDialog({
  open,
  onOpenChange,
  onSubmit,
  mutation,
  linkedAlertIds,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSubmit: (alertId: string) => Promise<unknown>;
  mutation: Busy;
  linkedAlertIds: string[];
}) {
  const { data } = useAlerts({ pageSize: 50, sort: "timestamp", order: "desc" });
  const [value, setValue] = React.useState("");
  const submit = useDialogSubmit(() => onOpenChange(false));
  const options = (data?.items ?? [])
    .filter((a) => !linkedAlertIds.includes(a.id) && !a.linkedCaseId)
    .map((a) => ({ value: a.id, label: `${a.ruleId} · ${a.ruleDescription.slice(0, 48)}` }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>ربط تنبيه Wazuh</DialogTitle>
          <DialogDescription>اربط تنبيهاً أمنياً بهذه القضية.</DialogDescription>
        </DialogHeader>
        <Field label="التنبيه">
          <Select value={value} onValueChange={setValue} placeholder="اختر تنبيهاً" options={options} className="w-full" />
        </Field>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>إلغاء</Button>
          <Button
            disabled={!value || mutation.isPending}
            onClick={() => submit(() => onSubmit(value), "تم ربط التنبيه")}
          >
            ربط
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* --- Link an alert to a case (from the alerts page) --- */

export function LinkToCaseDialog({
  open,
  onOpenChange,
  alertLabel,
  onSubmit,
  mutation,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  alertLabel: string;
  onSubmit: (caseId: string) => Promise<unknown>;
  mutation: Busy;
}) {
  const { data } = useInvestigations({ pageSize: 100 });
  const [value, setValue] = React.useState("");
  const submit = useDialogSubmit(() => onOpenChange(false));
  const options = (data?.items ?? [])
    .filter((i) => i.status !== "closed")
    .map((i) => ({ value: i.id, label: `${i.caseId} — ${i.title.slice(0, 44)}` }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>ربط التنبيه بقضية</DialogTitle>
          <DialogDescription>
            التنبيه: <span className="technical-value">{alertLabel}</span>
          </DialogDescription>
        </DialogHeader>
        <Field label="القضية">
          <Select value={value} onValueChange={setValue} placeholder="اختر قضية" options={options} className="w-full" />
        </Field>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>إلغاء</Button>
          <Button
            disabled={!value || mutation.isPending}
            onClick={() => submit(() => onSubmit(value), "تم ربط التنبيه بالقضية")}
          >
            ربط
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* --- Upload evidence ----------------------------------- */

export function UploadEvidenceDialog({
  open,
  onOpenChange,
  onSubmit,
  mutation,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSubmit: (input: {
    file: File;
    source: string;
    acquisitionTimestamp: string;
    classification: string;
  }) => Promise<unknown>;
  mutation: Busy;
}) {
  const [file, setFile] = React.useState<File | null>(null);
  const [source, setSource] = React.useState("document_upload");
  const [acq, setAcq] = React.useState(() => new Date().toISOString().slice(0, 16));
  const [classification, setClassification] = React.useState("restricted");
  const submit = useDialogSubmit(() => {
    onOpenChange(false);
    setFile(null);
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>إضافة دليل</DialogTitle>
          <DialogDescription>
            يُحسب SHA-256 على الخادم عند الاستلام وتُسجَّل نقطة الحيازة تلقائياً.
          </DialogDescription>
        </DialogHeader>
        <Field label="الملف">
          <Input type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="المصدر">
            <Select
              value={source}
              onValueChange={setSource}
              options={[
                { value: "device_extraction", label: "استخراج جهاز" },
                { value: "cctv", label: "كاميرات مراقبة" },
                { value: "dashcam", label: "كاميرا مركبة" },
                { value: "telematics", label: "بيانات تتبّع" },
                { value: "document_upload", label: "مستند مرفوع" },
                { value: "network_capture", label: "التقاط شبكة" },
                { value: "mobile_forensics", label: "أدلة الهواتف" },
                { value: "external_partner", label: "جهة خارجية" },
                { value: "field_photo", label: "معاينة ميدانية" },
              ]}
              className="w-full"
            />
          </Field>
          <Field label="التصنيف">
            <Select
              value={classification}
              onValueChange={setClassification}
              options={[
                { value: "internal", label: "داخلي" },
                { value: "restricted", label: "مقيَّد" },
                { value: "highly_restricted", label: "مقيَّد للغاية" },
              ]}
              className="w-full"
            />
          </Field>
        </div>
        <Field label="وقت الاستحواذ">
          <Input type="datetime-local" value={acq} onChange={(e) => setAcq(e.target.value)} />
        </Field>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>إلغاء</Button>
          <Button
            disabled={!file || mutation.isPending}
            onClick={() =>
              submit(
                () =>
                  onSubmit({
                    file: file!,
                    source,
                    acquisitionTimestamp: new Date(acq).toISOString(),
                    classification,
                  }),
                "تمت إضافة الدليل",
              )
            }
          >
            رفع
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* --- Generate report (metadata only) ------------------ */

export function GenerateReportDialog({
  open,
  onOpenChange,
  caseRef,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  caseRef: string;
}) {
  const [type, setType] = React.useState("preliminary");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>إنشاء تقرير</DialogTitle>
          <DialogDescription>
            <span className="inline-flex items-center gap-1">
              للقضية <TechnicalValue value={caseRef} kind="case_id" copyable={false} />
            </span>
          </DialogDescription>
        </DialogHeader>
        <Field label="نوع التقرير">
          <Select
            value={type}
            onValueChange={setType}
            options={[
              { value: "preliminary", label: "تقرير أولي" },
              { value: "final", label: "تقرير نهائي" },
              { value: "evidence_summary", label: "ملخص الأدلة" },
              { value: "referral", label: "تقرير إحالة" },
            ]}
            className="w-full"
          />
        </Field>
        <p className="rounded-sm bg-muted/50 p-2 text-2xs text-muted-foreground">
          <FlaskConical className="me-1 inline size-3" />
          إنشاء التقارير سيُفعَّل عند اكتمال خدمة التقارير في الواجهة الخلفية. تُدرج بيانات التقرير
          في صفحة التقارير.
        </p>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>إغلاق</Button>
          <Button
            onClick={() => {
              toast.info("سُجّل طلب إنشاء التقرير", "سيظهر في صفحة التقارير عند اكتماله");
              onOpenChange(false);
            }}
          >
            إنشاء
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
