import type { ReactNode } from "react";

/** Briques communes des schémas du cours (SVG, couleurs du thème). */

export const C = {
  fg: "var(--foreground)",
  muted: "var(--muted-foreground)",
  line: "var(--border)",
  card: "var(--card)",
  soft: "var(--muted)",
  primary: "var(--foreground)",
  in: "var(--in)",
  out: "var(--out)",
  probable: "var(--probable)",
  hyp: "var(--hypothese)",
  danger: "var(--destructive)",
};
export const MONO = "var(--font-mono)";

export function Box({
  x,
  y,
  w,
  h,
  color = C.line,
  fill = C.card,
  title,
  sub,
  dashed,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  color?: string;
  fill?: string;
  title?: string;
  sub?: string;
  dashed?: boolean;
}) {
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={8}
        fill={fill}
        stroke={color}
        strokeWidth={1.5}
        strokeDasharray={dashed ? "4 3" : undefined}
      />
      {title && (
        <text
          x={x + w / 2}
          y={y + (sub ? h / 2 - 3 : h / 2 + 4)}
          textAnchor="middle"
          fontSize={12}
          fontWeight={600}
          fill={C.fg}
        >
          {title}
        </text>
      )}
      {sub && (
        <text x={x + w / 2} y={y + h / 2 + 12} textAnchor="middle" fontSize={10} fontFamily={MONO} fill={C.muted}>
          {sub}
        </text>
      )}
    </g>
  );
}

export function Arrow({ d, color = C.muted, dashed, id }: { d: string; color?: string; dashed?: string; id: string }) {
  return (
    <g>
      <defs>
        <marker
          id={id}
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M0,0 L10,5 L0,10 z" fill={color} />
        </marker>
      </defs>
      <path d={d} fill="none" stroke={color} strokeWidth={1.75} strokeDasharray={dashed} markerEnd={`url(#${id})`} />
    </g>
  );
}

export function Label({
  x,
  y,
  children,
  color = C.muted,
  size = 10,
  anchor = "middle",
  weight,
}: {
  x: number;
  y: number;
  children: ReactNode;
  color?: string;
  size?: number;
  anchor?: "start" | "middle" | "end";
  weight?: number;
}) {
  return (
    <text x={x} y={y} textAnchor={anchor} fontSize={size} fill={color} fontWeight={weight}>
      {children}
    </text>
  );
}

/** Texte sur plusieurs lignes (le SVG ne revient pas à la ligne tout seul). */
export function Lines({
  x,
  y,
  lines,
  size = 10,
  color = C.muted,
  anchor = "middle",
  weight,
  gap,
  mono,
}: {
  x: number;
  y: number;
  lines: string[];
  size?: number;
  color?: string;
  anchor?: "start" | "middle" | "end";
  weight?: number;
  gap?: number;
  mono?: boolean;
}) {
  const g = gap ?? size + 3;
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      fontSize={size}
      fill={color}
      fontWeight={weight}
      fontFamily={mono ? MONO : undefined}
    >
      {lines.map((l, i) => (
        <tspan key={i} x={x} dy={i === 0 ? 0 : g}>
          {l}
        </tspan>
      ))}
    </text>
  );
}

/** Cadre avec un titre et plusieurs lignes de texte. */
export function Card({
  x,
  y,
  w,
  h,
  color = C.line,
  title,
  lines = [],
  tint,
  dashed,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  color?: string;
  title: string;
  lines?: string[];
  tint?: boolean;
  dashed?: boolean;
}) {
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={8}
        fill={tint ? color : C.card}
        fillOpacity={tint ? 0.08 : 1}
        stroke={color}
        strokeWidth={1.5}
        strokeDasharray={dashed ? "4 3" : undefined}
      />
      <text
        x={x + w / 2}
        y={y + 16}
        textAnchor="middle"
        fontSize={11}
        fontWeight={600}
        fill={color === C.line ? C.fg : color}
      >
        {title}
      </text>
      <Lines x={x + w / 2} y={y + 30} lines={lines} size={9.5} gap={12} />
    </g>
  );
}

/** Pastille numérotée. */
export function Num({ x, y, n, color = C.primary }: { x: number; y: number; n: number | string; color?: string }) {
  return (
    <g>
      <circle cx={x} cy={y} r={9} fill={color} />
      <text x={x} y={y + 3.5} textAnchor="middle" fontSize={10} fontWeight={700} fill="#fff">
        {n}
      </text>
    </g>
  );
}
