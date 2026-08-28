import * as React from "react";
import { cn } from "@/lib/utils";

export interface DefinitionItem {
  term: React.ReactNode;
  description: React.ReactNode;
  /** Span the full width (e.g. long text / description fields). */
  wide?: boolean;
}

/**
 * Key/value block for entity headers (claim info, evidence metadata, case
 * details). Terms are muted + small; descriptions carry the data weight.
 */
export function DefinitionList({
  items,
  columns = 2,
  className,
}: {
  items: DefinitionItem[];
  columns?: 1 | 2 | 3;
  className?: string;
}) {
  const colClass =
    columns === 3
      ? "sm:grid-cols-2 lg:grid-cols-3"
      : columns === 2
        ? "sm:grid-cols-2"
        : "grid-cols-1";

  return (
    <dl className={cn("grid grid-cols-1 gap-x-6 gap-y-3", colClass, className)}>
      {items.map((item, i) => (
        <div
          key={i}
          className={cn("flex flex-col gap-0.5", item.wide && "sm:col-span-full")}
        >
          <dt className="text-2xs font-medium uppercase tracking-wide text-muted-foreground">
            {item.term}
          </dt>
          <dd className="text-sm text-foreground">{item.description}</dd>
        </div>
      ))}
    </dl>
  );
}
