"use client";

import * as React from "react";
import { Check, Copy } from "lucide-react";
import { cn, copyToClipboard } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useI18n } from "@/lib/i18n/provider";

interface CopyButtonProps {
  value: string;
  className?: string;
  /** Visually hidden label for screen readers. */
  label?: string;
}

/** Small copy-to-clipboard affordance used beside technical values. */
export function CopyButton({ value, className, label }: CopyButtonProps) {
  const { t } = useI18n();
  const [copied, setCopied] = React.useState(false);

  async function onCopy() {
    const ok = await copyToClipboard(value);
    if (!ok) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={onCopy}
          aria-label={label ?? t("action.copy")}
          className={cn(
            "inline-flex size-5 shrink-0 items-center justify-center rounded-xs text-muted-foreground/70 transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            className,
          )}
        >
          {copied ? (
            <Check className="size-3.5 text-success" />
          ) : (
            <Copy className="size-3.5" />
          )}
        </button>
      </TooltipTrigger>
      <TooltipContent>{copied ? t("action.copied") : t("action.copy")}</TooltipContent>
    </Tooltip>
  );
}
