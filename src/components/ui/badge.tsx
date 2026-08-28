import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-sm border px-1.5 py-0.5 text-2xs font-medium leading-none transition-colors focus:outline-none",
  {
    variants: {
      variant: {
        default: "border-transparent bg-secondary text-secondary-foreground",
        outline: "border-border text-foreground",
        // Semantic subtle treatments — see src/lib/constants/status.ts
        success:
          "border-success-border bg-success-subtle text-success-subtle-foreground",
        warning:
          "border-warning-border bg-warning-subtle text-warning-subtle-foreground",
        danger: "border-danger-border bg-danger-subtle text-danger-subtle-foreground",
        critical:
          "border-critical-border bg-critical-subtle text-critical-subtle-foreground",
        info: "border-info-border bg-info-subtle text-info-subtle-foreground",
        muted: "border-border bg-muted text-muted-foreground",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {
  asChild?: boolean;
}

function Badge({ className, variant, asChild, ...props }: BadgeProps) {
  const Comp = asChild ? Slot : "span";
  return <Comp className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
