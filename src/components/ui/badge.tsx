import { cva, type VariantProps } from "class-variance-authority";
import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-md border px-1.5 py-px text-[11px] font-medium leading-[18px] tracking-[0.01em]",
  {
    variants: {
      variant: {
        default: "border-border bg-transparent text-muted-foreground",
        in: "border-in/50 bg-transparent text-in",
        out: "border-out/50 bg-transparent text-out",
        etabli: "border-etabli/50 bg-transparent text-etabli",
        probable: "border-probable/50 bg-transparent text-probable",
        hypothese: "border-hypothese/50 bg-transparent text-hypothese",
        danger: "border-transparent bg-destructive font-semibold text-background",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export function Badge({
  className,
  variant,
  ...props
}: HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
