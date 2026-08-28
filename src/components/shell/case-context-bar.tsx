"use client";

import Link from "next/link";
import { FolderSearch, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCaseContext } from "@/stores/case-context";

/**
 * Persistent indicator of the case an investigator is "working inside".
 * When set, downstream screens (Evidence, Alerts, Scenario Lab) default their
 * filters to this case. Purely a UI convenience — not an access boundary.
 */
export function CaseContextBar() {
  const { caseId, caseRef, caseTitle, clearCase } = useCaseContext();
  if (!caseId) return null;

  return (
    <div className="flex items-center gap-2 border-b border-info-border bg-info-subtle/50 px-4 py-1.5 text-xs">
      <FolderSearch className="size-3.5 text-info-subtle-foreground" />
      <span className="text-muted-foreground">سياق القضية النشط:</span>
      <Link
        href={`/investigations/${caseId}`}
        className="font-medium text-info-subtle-foreground hover:underline"
      >
        <span className="technical-value">{caseRef}</span>
        {caseTitle && <span className="ms-2 text-muted-foreground">— {caseTitle}</span>}
      </Link>
      <Button
        variant="ghost"
        size="icon-sm"
        className="ms-auto size-6"
        onClick={clearCase}
        aria-label="إنهاء سياق القضية"
      >
        <X className="size-3.5" />
      </Button>
    </div>
  );
}
