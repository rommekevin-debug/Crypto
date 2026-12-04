import type { ComponentType, SVGProps } from "react";

export type ToneIcon = ComponentType<SVGProps<SVGSVGElement>>;

/** Pictogramme d'une rubrique : carré teinté de sa couleur (même style sur tous les écrans). */
export function ToneLogo({ icon: I, tone, size = 40 }: { icon: ToneIcon; tone: string; size?: number }) {
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-[10px] border"
      style={{
        width: size,
        height: size,
        color: tone,
        background: `color-mix(in srgb, ${tone} 12%, var(--card))`,
        borderColor: `color-mix(in srgb, ${tone} 30%, transparent)`,
      }}
      aria-hidden
    >
      <I width={size / 2} height={size / 2} strokeWidth={1.7} />
    </span>
  );
}
