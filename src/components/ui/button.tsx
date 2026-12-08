import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

/*
 * Composant au style shadcn/ui (MIT), écrit localement : aucune ressource externe.
 * Trois niveaux de boutons :
 *  - principal (default / accent) : plein, couleur d'accent, plus haut ; un seul par écran ;
 *  - secondaire (outline) : contour épais de la couleur d'accent ;
 *  - discret (link / ghost) : lien souligné ou simple teinte au survol.
 * Tous réagissent au toucher (léger enfoncement) en 150 ms.
 */
const buttonVariants = cva(
  "inline-flex min-h-11 select-none items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 text-sm font-medium tracking-[0.005em] transition-[background-color,border-color,color,box-shadow,transform,scale] duration-150 ease-out active:scale-[0.97] motion-reduce:active:scale-100 disabled:pointer-events-none disabled:opacity-45 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "min-h-12 bg-primary bg-[linear-gradient(180deg,rgb(255_255_255/0.14),rgb(255_255_255/0)_60%)] px-5 font-semibold text-primary-foreground shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_1px_2px_rgb(0_0_0/0.2),0_6px_16px_-4px_color-mix(in_srgb,var(--primary)_55%,transparent)] hover:bg-primary/90 active:shadow-none",
        accent:
          "min-h-12 bg-primary bg-[linear-gradient(180deg,rgb(255_255_255/0.14),rgb(255_255_255/0)_60%)] px-5 font-semibold text-primary-foreground shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_1px_2px_rgb(0_0_0/0.2),0_6px_16px_-4px_color-mix(in_srgb,var(--primary)_55%,transparent)] hover:bg-primary/90 active:shadow-none",
        outline:
          "border-[1.5px] border-primary/75 bg-card font-semibold text-primary hover:border-primary hover:bg-primary-soft active:bg-primary-soft",
        ghost: "text-foreground hover:bg-muted active:bg-muted",
        link: "min-h-9 px-1 text-primary underline decoration-1 underline-offset-4 hover:decoration-2",
        destructive: "bg-destructive font-semibold text-background hover:bg-destructive/90",
      },
      size: {
        default: "",
        sm: "min-h-9 rounded-md px-3 text-[13px]",
        icon: "size-11 px-0",
      },
    },
    compoundVariants: [
      { variant: ["default", "accent"], size: "sm", className: "min-h-10 px-3.5" },
      { variant: "link", size: "sm", className: "min-h-8 px-0.5" },
    ],
    defaultVariants: { variant: "default", size: "default" },
  },
);

export function Button({
  className,
  variant,
  size,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonVariants>) {
  return <button className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

export { buttonVariants };
