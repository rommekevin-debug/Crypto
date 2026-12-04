import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "min-h-11 w-full rounded-lg border border-border bg-card px-3 text-base outline-none transition-colors placeholder:text-muted-foreground/70 hover:border-foreground/40 focus-visible:border-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-foreground",
        className,
      )}
      {...props}
    />
  );
}
