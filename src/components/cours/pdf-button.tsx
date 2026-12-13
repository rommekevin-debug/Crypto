"use client";

import { useState } from "react";
import { IconDownload } from "@/components/ui/icons";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

/**
 * Export PDF d'un chapitre (slug) ou du cours entier, pour le lire hors ligne. Le fichier est fabriqué dans
 * le navigateur à partir du texte et des schémas du cours, sans appel à un serveur ; le générateur n'est
 * chargé qu'au premier appui.
 */
export function CoursePdfButton({ slug, label, className }: { slug?: string; label?: string; className?: string }) {
  const [busy, setBusy] = useState(false);
  const run = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const [{ buildCoursePdf, coursePdfName }, { COURSE, COURSE_BY_SLUG }, { download }, { diagramImages }] =
        await Promise.all([
          import("@/lib/export/course-pdf"),
          import("@/lib/help/course"),
          import("@/lib/export/deliver"),
          import("./diagram-images"),
        ]);
      const chapters = slug ? [COURSE_BY_SLUG[slug]].filter(Boolean) : COURSE;
      if (!chapters.length) throw new Error("chapitre inconnu");
      const diagrams = await diagramImages(
        chapters.flatMap((c) => c.blocks.flatMap((b) => (b.type === "diagram" ? [b.id] : []))),
      );
      const content = buildCoursePdf({
        chapters,
        generatedAt: new Date(),
        origin: window.location.origin,
        diagrams,
      }) as Uint8Array<ArrayBuffer>;
      const filename = coursePdfName(chapters);
      download({ filename, content, mime: "application/pdf" });
      toast({ message: `PDF prêt : ${filename}`, tone: "success" });
    } catch {
      toast({ message: "L'export PDF n'a pas abouti. Réessayez.", tone: "danger" });
    } finally {
      setBusy(false);
    }
  };
  return (
    <button
      type="button"
      onClick={run}
      disabled={busy}
      aria-label={label ?? (slug ? "Exporter ce chapitre en PDF" : "Exporter tout le cours en PDF")}
      title={slug ? "Chapitre en PDF, avec les schémas et les définitions des termes" : undefined}
      className={cn(
        "inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-xs font-semibold text-foreground shadow-sm transition-[scale,opacity] active:scale-95 disabled:opacity-60",
        className,
      )}
    >
      <IconDownload width={14} height={14} className={cn(busy && "animate-pulse")} aria-hidden />
      {label ?? "PDF"}
    </button>
  );
}
