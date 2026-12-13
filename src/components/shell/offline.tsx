"use client";

import { useEffect, useState } from "react";
import { IconOffline } from "@/components/ui/icons";

/** Évènement émis par les appels au serveur quand le réseau manque (voir lib/ui/api). */
export const OFFLINE_EVENT = "kryptoflux:hors-ligne";

/**
 * Bandeau « Hors ligne » et enregistrement du service worker (copie des pages sur l'appareil).
 * Hors ligne, les pages déjà visitées et les fiches déjà consultées (cache du téléphone) restent lisibles.
 */
export function OfflineSupport() {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const on = () => setOffline(false);
    const off = () => setOffline(true);
    const t = setTimeout(() => setOffline(!navigator.onLine), 0);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    window.addEventListener(OFFLINE_EVENT, off);
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => undefined);
    }
    return () => {
      clearTimeout(t);
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
      window.removeEventListener(OFFLINE_EVENT, off);
    };
  }, []);

  if (!offline) return null;
  return (
    <div
      role="status"
      className="fade-in mb-4 flex items-start gap-3 rounded-xl border-[1.5px] border-probable bg-probable/10 p-3 text-sm"
    >
      <IconOffline width={20} height={20} className="mt-0.5 shrink-0 text-probable" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">Hors ligne</p>
        <p className="text-[13px] leading-relaxed text-muted-foreground">
          Les pages déjà visitées, les fiches déjà consultées et vos dossiers restent lisibles sur ce téléphone. Les
          nouvelles recherches reprendront au retour du réseau.
        </p>
      </div>
      <button
        type="button"
        onClick={() => setOffline(!navigator.onLine)}
        className="shrink-0 rounded-md px-2 py-1 text-[13px] font-semibold text-primary underline underline-offset-4"
      >
        Vérifier
      </button>
    </div>
  );
}
