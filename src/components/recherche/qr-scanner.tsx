"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { addressFromQr } from "@/lib/chains/qr";

/**
 * Lecture d'un QR code, entièrement dans le téléphone : caméra arrière, ou photo / capture d'écran.
 * Décodage par le navigateur (BarcodeDetector) quand il le sait, sinon par la bibliothèque jsQR
 * (Apache-2.0) chargée seulement à l'ouverture. Aucune image n'est envoyée au serveur.
 */

type Decoder = (source: CanvasImageSource, w: number, h: number) => Promise<string | null>;

interface BarcodeDetectorLike {
  detect(source: CanvasImageSource): Promise<{ rawValue: string }[]>;
}
declare global {
  interface Window {
    BarcodeDetector?: { new (o: { formats: string[] }): BarcodeDetectorLike; getSupportedFormats?: () => Promise<string[]> };
  }
}

async function makeDecoder(): Promise<Decoder> {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  let native: BarcodeDetectorLike | null = null;
  try {
    const BD = window.BarcodeDetector;
    if (BD && (!BD.getSupportedFormats || (await BD.getSupportedFormats()).includes("qr_code"))) native = new BD({ formats: ["qr_code"] });
  } catch {
    native = null;
  }
  const jsQR = (await import("jsqr")).default;
  return async (source, w, h) => {
    if (native) {
      try {
        const r = await native.detect(source);
        if (r[0]?.rawValue) return r[0].rawValue;
      } catch {
        // on tente jsQR
      }
    }
    if (!ctx || !w || !h) return null;
    const scale = Math.min(1, 960 / Math.max(w, h));
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    return jsQR(img.data, img.width, img.height, { inversionAttempts: "attemptBoth" })?.data ?? null;
  };
}

export function QrScanner({ onClose, onResult }: { onClose: () => void; onResult: (text: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const decoder = useRef<Promise<Decoder> | null>(null);
  const [status, setStatus] = useState<"start" | "scan" | "nocam">("start");
  const [notice, setNotice] = useState<string | null>(null);

  const getDecoder = () => (decoder.current ??= makeDecoder());

  /** Contenu lu : adresse reconnue → résultat ; sinon, on l'explique et on continue. */
  const handle = (text: string): boolean => {
    const found = addressFromQr(text);
    if (found) {
      navigator.vibrate?.(60);
      onResult(found);
      return true;
    }
    setNotice(`QR code lu, mais sans adresse reconnue : « ${text.length > 60 ? `${text.slice(0, 60)}…` : text} »`);
    return false;
  };
  const handleRef = useRef(handle);
  useEffect(() => {
    handleRef.current = handle;
  });

  // Caméra arrière et analyse d'une image toutes les 200 ms.
  useEffect(() => {
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;
    let last = "";
    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("caméra indisponible");
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
        if (stopped) return;
        const v = video.current;
        if (!v) return;
        v.srcObject = stream;
        await v.play();
        setStatus("scan");
        const decode = await getDecoder();
        const tick = async () => {
          if (stopped) return;
          if (v.readyState >= 2) {
            const text = await decode(v, v.videoWidth, v.videoHeight);
            if (text && text !== last) {
              last = text;
              if (handleRef.current(text)) return;
            }
          }
          timer = setTimeout(tick, 200);
        };
        void tick();
      } catch {
        if (!stopped) setStatus("nocam");
      }
    })();
    return () => {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  // Échap ferme.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function fromFile(f: File | undefined) {
    if (!f) return;
    setNotice("Lecture de l'image…");
    try {
      const bmp = await createImageBitmap(f);
      const decode = await getDecoder();
      const text = await decode(bmp, bmp.width, bmp.height);
      bmp.close();
      if (!text) setNotice("Aucun QR code trouvé sur cette image. Recadrez la capture autour du QR code et réessayez.");
      else handle(text);
    } catch {
      setNotice("Image illisible.");
    }
  }

  return (
    <div role="dialog" aria-modal="true" aria-label="Lire un QR code" className="fixed inset-0 z-50 flex flex-col bg-black text-white">
      <div className="flex items-center justify-between px-4 py-3">
        <span className="text-[15px] font-semibold">Lire un QR code</span>
        <button type="button" onClick={onClose} className="flex size-11 items-center justify-center rounded-full bg-white/10 text-lg" aria-label="Fermer">
          ✕
        </button>
      </div>

      <div className="relative flex flex-1 items-center justify-center overflow-hidden">
        <video ref={video} playsInline muted className="absolute inset-0 size-full object-cover" />
        {status !== "nocam" && (
          <div className="relative size-64 max-w-[75vw] max-h-[75vw]" aria-hidden>
            <div className="absolute inset-0 rounded-3xl shadow-[0_0_0_100vmax_rgba(0,0,0,0.55)]" />
            {(["top-0 left-0 border-t-4 border-l-4 rounded-tl-3xl", "top-0 right-0 border-t-4 border-r-4 rounded-tr-3xl", "bottom-0 left-0 border-b-4 border-l-4 rounded-bl-3xl", "bottom-0 right-0 border-b-4 border-r-4 rounded-br-3xl"] as const).map((c) => (
              <span key={c} className={`absolute size-10 border-white ${c}`} />
            ))}
            <span className="qr-sweep absolute inset-x-4 h-0.5 rounded-full bg-white/90 shadow-[0_0_12px_2px_rgba(255,255,255,0.6)]" />
          </div>
        )}
        {status === "nocam" && (
          <p className="relative max-w-xs px-6 text-center text-sm text-white/85">
            Caméra indisponible ou refusée. Autorisez la caméra pour ce site dans les réglages du navigateur, ou choisissez une photo du QR code.
          </p>
        )}
      </div>

      <div className="space-y-3 px-4 pt-3 pb-[calc(env(safe-area-inset-bottom,0px)+16px)]">
        <p aria-live="polite" className="min-h-10 text-center text-[13px] text-white/85">
          {notice ?? (status === "scan" ? "Placez le QR code dans le cadre." : status === "start" ? "Ouverture de la caméra…" : "")}
        </p>
        <input ref={file} type="file" accept="image/*" className="hidden" onChange={(e) => void fromFile(e.target.files?.[0])} />
        <Button type="button" variant="outline" className="w-full border-white/60 text-white hover:bg-white hover:text-black" onClick={() => file.current?.click()}>
          Depuis une photo ou une capture d&apos;écran
        </Button>
      </div>
    </div>
  );
}
