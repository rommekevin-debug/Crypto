"use client";

import { useEffect, useRef } from "react";

/*
 * Fond animé du site : de larges faisceaux lumineux, flous, qui montent lentement en diagonale.
 * Écrit pour Kryptoflux sur le modèle du composant « Beams Background » de 21st.dev, sans dépendance.
 *
 * Sobre pour un téléphone :
 * - dessin dans un petit canevas (1/6 de l'écran) agrandi par le navigateur : le flou vient de
 *   l'agrandissement, aucun filtre coûteux recalculé à chaque image ;
 * - 30 images par seconde au plus, arrêt quand l'onglet est caché ;
 * - image fixe si le téléphone limite les animations.
 * Couleurs : les teintes vives du thème (accent bleu, violet, vert, bleu ciel ; valeurs du thème sombre de
 * globals.css), plus présentes sur fond sombre, plus douces sur fond clair.
 */

type Beam = { x: number; y: number; w: number; len: number; angle: number; speed: number; alpha: number; color: string; pulse: number; pulseSpeed: number };

const SCALE = 6; // 1 pixel du canevas = 6 pixels à l'écran
const COUNT = 14;
/** --primary, --hypothese, --in, --etabli du thème sombre, en « r, g, b ». */
const PALETTE = ["142, 170, 255", "171, 155, 224", "111, 191, 148", "143, 176, 232", "142, 170, 255", "171, 155, 224"];

export function BeamsBackground() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const dark = window.matchMedia("(prefers-color-scheme: dark)");
    let W = 0;
    let H = 0;
    let colors: string[] = [];
    let strength = 1;
    let beams: Beam[] = [];
    let raf = 0;
    let last = 0;

    const readColors = () => {
      colors = PALETTE;
      // Sur fond clair, des teintes pastel plus couvrantes ; sur fond sombre, une lueur plus légère.
      strength = dark.matches ? 1.1 : 1.6;
    };

    const make = (i: number, fresh: boolean): Beam => ({
      x: ((i % 5) + Math.random()) * (W / 5) + W * 0.25,
      y: fresh ? Math.random() * H * 1.4 : H + H * 0.3 + Math.random() * H * 0.5,
      w: W * (0.18 + Math.random() * 0.18),
      len: H * (1.1 + Math.random() * 0.6),
      angle: ((-32 + Math.random() * 8) * Math.PI) / 180,
      // Lent : environ 10 à 18 pixels d'écran par seconde.
      speed: (10 + Math.random() * 8) / SCALE,
      alpha: 0.16 + Math.random() * 0.12,
      color: colors[i % colors.length],
      pulse: Math.random() * Math.PI * 2,
      pulseSpeed: 0.25 + Math.random() * 0.3,
    });

    const resize = () => {
      W = Math.max(1, Math.ceil(window.innerWidth / SCALE));
      H = Math.max(1, Math.ceil(window.innerHeight / SCALE));
      canvas.width = W;
      canvas.height = H;
      readColors();
      beams = Array.from({ length: COUNT }, (_, i) => make(i, true));
    };

    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      for (const b of beams) {
        const a = b.alpha * strength * (0.8 + Math.sin(b.pulse) * 0.2);
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.angle);
        const g = ctx.createLinearGradient(0, 0, 0, b.len);
        g.addColorStop(0, `rgba(${b.color}, 0)`);
        g.addColorStop(0.25, `rgba(${b.color}, ${a * 0.6})`);
        g.addColorStop(0.5, `rgba(${b.color}, ${a})`);
        g.addColorStop(0.75, `rgba(${b.color}, ${a * 0.6})`);
        g.addColorStop(1, `rgba(${b.color}, 0)`);
        ctx.fillStyle = g;
        // Bords adoucis : trois bandes superposées de plus en plus étroites.
        for (const k of [1, 0.66, 0.33]) {
          ctx.globalAlpha = 0.45;
          ctx.fillRect((-b.w * k) / 2, 0, b.w * k, b.len);
        }
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    };

    const step = (t: number) => {
      raf = requestAnimationFrame(step);
      if (t - last < 33) return; // 30 images par seconde au plus
      const dt = Math.min(0.1, (t - last) / 1000);
      last = t;
      beams.forEach((b, i) => {
        b.y -= b.speed * dt * 6;
        b.x += b.speed * dt * 6 * Math.tan(-b.angle) * 0.3;
        b.pulse += b.pulseSpeed * dt;
        if (b.y + b.len < -H * 0.2) beams[i] = make(i, false);
      });
      draw();
    };

    const start = () => {
      cancelAnimationFrame(raf);
      if (motion.matches || document.hidden) {
        draw();
        return;
      }
      last = performance.now();
      raf = requestAnimationFrame(step);
    };

    const onScheme = () => {
      readColors();
      beams.forEach((b, i) => (b.color = colors[i % colors.length]));
      draw();
    };

    resize();
    draw();
    start();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", start);
    motion.addEventListener("change", start);
    dark.addEventListener("change", onScheme);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", start);
      motion.removeEventListener("change", start);
      dark.removeEventListener("change", onScheme);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 -z-10 h-full w-full blur-md" />;
}
