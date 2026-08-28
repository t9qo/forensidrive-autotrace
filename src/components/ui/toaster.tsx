"use client";

import { CheckCircle2, Info, TriangleAlert, X, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToastStore, type ToastTone } from "@/stores/toast";

const TONE: Record<ToastTone, { icon: typeof Info; cls: string }> = {
  default: { icon: Info, cls: "border-info-border" },
  success: { icon: CheckCircle2, cls: "border-success-border" },
  warning: { icon: TriangleAlert, cls: "border-warning-border" },
  danger: { icon: XCircle, cls: "border-critical-border" },
};

const ICON_COLOR: Record<ToastTone, string> = {
  default: "text-info",
  success: "text-success",
  warning: "text-warning",
  danger: "text-critical",
};

export function Toaster() {
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[100] flex flex-col items-center gap-2 p-4">
      {toasts.map((t) => {
        const { icon: Icon, cls } = TONE[t.tone];
        return (
          <div
            key={t.id}
            role="status"
            className={cn(
              "pointer-events-auto flex w-full max-w-sm items-start gap-2.5 rounded-md border bg-popover p-3 shadow-lg",
              "animate-in slide-in-from-bottom-2 fade-in-0",
              cls,
            )}
          >
            <Icon className={cn("mt-0.5 size-4 shrink-0", ICON_COLOR[t.tone])} />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <p className="text-sm font-medium text-foreground">{t.title}</p>
              {t.description && (
                <p className="text-xs text-muted-foreground">{t.description}</p>
              )}
            </div>
            <button
              onClick={() => dismiss(t.id)}
              className="shrink-0 rounded-xs text-muted-foreground hover:text-foreground"
              aria-label="إغلاق"
            >
              <X className="size-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
