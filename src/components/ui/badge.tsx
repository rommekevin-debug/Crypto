import { cva, type VariantProps } from "class-variance-authority";
import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-md border px-1.5 py-px text-[11px] font-medium leading-[18px] tracking-[0.01em]",
  {
    variants: {
      variant: {
        default: "border-border bg-muted text-muted-foreground",
        in: "border-in/25 bg-in/10 text-in",
        out: "border-out/25 bg-out/10 text-out",
        etabli: "border-etabli/25 bg-etabli/10 text-etabli",
        probable: "border-probable/30 bg-probable/10 text-probable",
        hypothese: "border-hypothese/25 bg-hypothese/10 text-hypothese",
        danger: "border-transparent bg-destructive font-semibold text-white",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export function Badge({ className, variant, ...props }: HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
