import * as React from "react";
import { FlaskConical } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Wraps any Scenario Lab output. The hatched warning surface (see globals.css
 * `[data-simulation]`) plus the persistent header make simulated results
 * impossible to confuse with a real investigation finding.
 */
export function SimulationBanner({
  children,
  title = "نتيجة محاكاة",
  description = "هذه النتيجة ناتجة عن مدخلات افتراضية في مختبر السيناريوهات ولا تُعدّ استنتاجاً تحقيقياً.",
  className,
}: {
  children?: React.ReactNode;
  title?: string;
  description?: string;
  className?: string;
}) {
  return (
    <section
      data-simulation=""
      className={cn("rounded-card border p-4", className)}
      aria-label="محتوى محاكاة"
    >
      <div className="mb-3 flex items-start gap-2">
        <span className="flex size-6 shrink-0 items-center justify-center rounded-sm bg-warning text-warning-foreground">
          <FlaskConical className="size-3.5" />
        </span>
        <div className="flex flex-col gap-0.5">
          <span className="text-sm font-semibold text-warning-subtle-foreground">
            {title}
          </span>
          <span className="text-xs text-muted-foreground">{description}</span>
        </div>
      </div>
      {children}
    </section>
  );
}

/** Inline chip for list rows / table cells that carry simulated data. */
export function SimulationTag({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-sm border border-warning-border bg-warning-subtle px-1.5 py-0.5 text-2xs font-medium text-warning-subtle-foreground",
        className,
      )}
    >
      <FlaskConical className="size-3" />
      محاكاة
    </span>
  );
}
