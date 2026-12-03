import { cva, type VariantProps } from "class-variance-authority";
import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const badgeVariants = cva("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium", {
  variants: {
    variant: {
      default: "border-border bg-muted text-foreground",
      in: "border-transparent bg-in/15 text-in",
      out: "border-transparent bg-out/15 text-out",
      etabli: "border-transparent bg-etabli/15 text-etabli",
      probable: "border-transparent bg-probable/15 text-probable",
      hypothese: "border-transparent bg-hypothese/15 text-hypothese",
      danger: "border-transparent bg-destructive text-white",
    },
  },
  defaultVariants: { variant: "default" },
});

export function Badge({ className, variant, ...props }: HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
