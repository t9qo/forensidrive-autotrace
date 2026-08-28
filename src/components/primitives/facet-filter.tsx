"use client";

import * as React from "react";
import type { Severity } from "@/domain";
import { cn } from "@/lib/utils";
import { Select } from "@/components/ui/select";
import { SEVERITY_META, SEVERITY_ORDER } from "@/lib/constants/severity";
import { SeverityDot } from "@/components/domain/severity-badge";

/** Single-select facet backed by useTableQuery's `filters`. */
export function FacetSelect({
  label,
  paramKey,
  options,
  values,
  onChange,
}: {
  label: string;
  paramKey: string;
  options: { value: string; label: string }[];
  values: string[];
  onChange: (key: string, values: string[]) => void;
}) {
  return (
    <Select
      aria-label={label}
      value={values[0] ?? ""}
      placeholder={label}
      options={options}
      onValueChange={(v) => onChange(paramKey, v ? [v] : [])}
      className="w-[10rem]"
    />
  );
}

/** Multi-select severity toggle group (Wazuh alerts, accidents). */
export function SeverityFilter({
  active,
  onToggle,
  className,
}: {
  active: string[];
  onToggle: (key: string, value: string) => void;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-center gap-1", className)}>
      {SEVERITY_ORDER.map((sev) => {
        const on = active.includes(sev);
        return (
          <button
            key={sev}
            type="button"
            onClick={() => onToggle("severity", sev)}
            aria-pressed={on}
            className={cn(
              "inline-flex items-center gap-1 rounded-sm border px-2 py-1 text-2xs font-medium transition-colors",
              on
                ? "border-primary bg-accent text-accent-foreground"
                : "border-border text-muted-foreground hover:text-foreground",
            )}
          >
            <SeverityDot severity={sev as Severity} />
            {SEVERITY_META[sev as Severity].labelAr}
          </button>
        );
      })}
    </div>
  );
}
