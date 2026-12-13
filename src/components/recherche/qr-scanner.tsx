"use client";

import { ChainIcon } from "@/components/ui/crypto-icon";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { IconCamera, IconImage } from "@/components/ui/icons";
import { addressFromQr } from "@/lib/chains/qr";
import { addressesFromText, type FoundAddress } from "@/lib/chains/text-extract";
import type { Zone } from "@/lib/ocr/read";
import { CHAIN_LABELS } from "@/lib/chains/types";

/**
 * Lecture d'un QR code, entièrement dans le téléphone : caméra arrière, ou photo / capture d'écran.
 * Sur une image sans QR code, l'adresse écrite est lue (reconnaissance de texte, voir lib/ocr/read.ts).
 * Décodage par le navigateur (BarcodeDetector) quand il le sait, sinon par la bibliothèque jsQR
 * (Apache-2.0) chargée seulement à l'ouverture. Aucune image n'est envoyée au serveur.
 */

type Decoder = (source: CanvasImageSource, w: number, h: number) => Promise<string | null>;

interface BarcodeDetectorLike {
  detect(source: CanvasImageSource): Promise<{ rawValue: string }[]>;
}
declare global {
  interface Window {
    BarcodeDetector?: {
      new (o: { formats: string[] }): BarcodeDetectorLike;
      getSupportedFormats?: () => Promise<string[]>;
    };
    /** Photo en pleine résolution du capteur (Chrome sur Android), plus nette qu'une image du flux vidéo. */
    ImageCapture?: new (track: MediaStreamTrack) => { takePhoto(): Promise<Blob> };
  }
}

async function makeDecoder(): Promise<Decoder> {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  let native: BarcodeDetectorLike | null = null;
  try {
    const BD = window.BarcodeDetector;
    if (BD && (!BD.getSupportedFormats || (await BD.getSupportedFormats()).includes("qr_code")))
      native = new BD({ formats: ["qr_code"] });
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
  const track = useRef<MediaStreamTrack | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const decoder = useRef<Promise<Decoder> | null>(null);
  const [status, setStatus] = useState<"start" | "scan" | "nocam">("start");
  const [notice, setNotice] = useState<string | null>(null);
  // Photo en cours d'examen (QR code absent) : image, zone encadrée, résultat de lecture.
  const [shot, setShot] = useState<{ bmp: ImageBitmap; url: string } | null>(null);
  const [zone, setZone] = useState<Zone | null>(null);
  const [found, setFound] = useState<FoundAddress[] | null>(null);
  const [text, setText] = useState("");
  const [reading, setReading] = useState<{ p: number; step: string } | null>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);

  const getDecoder = () => (decoder.current ??= makeDecoder());

  /** Contenu lu : adresse reconnue → résultat ; sinon, on l'explique et on continue. */
  const handle = (txt: string): boolean => {
    const a = addressFromQr(txt);
    if (a) {
      navigator.vibrate?.(60);
      onResult(a);
      return true;
    }
    setNotice(`QR code lu, mais sans adresse reconnue : « ${txt.length > 60 ? `${txt.slice(0, 60)}…` : txt} »`);
    return false;
  };
  const handleRef = useRef(handle);
  useEffect(() => {
    handleRef.current = handle;
  });

  // Caméra arrière et analyse d'une image toutes les 200 ms (arrêtée pendant l'examen d'une photo).
  const photoMode = !!shot;
  useEffect(() => {
    if (photoMode) return;
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;
    let last = "";
    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("caméra indisponible");
        // Définition la plus haute possible : le petit texte d'une adresse reste lisible sur la photo.
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" }, width: { ideal: 3840 }, height: { ideal: 2160 } },
          audio: false,
        });
        if (stopped) return;
        track.current = stream.getVideoTracks()[0] ?? null;
        const v = video.current;
        if (!v) return;
        v.srcObject = stream;
        await v.play();
        setStatus("scan");
        const decode = await getDecoder();
        const tick = async () => {
          if (stopped) return;
          if (v.readyState >= 2) {
            const t = await decode(v, v.videoWidth, v.videoHeight);
            if (t && t !== last) {
              last = t;
              if (handleRef.current(t)) return;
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
      track.current = null;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [photoMode]);

  // Échap ferme.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Libère l'image quand on la quitte.
  useEffect(() => {
    return () => {
      if (shot) {
        shot.bmp.close();
        URL.revokeObjectURL(shot.url);
      }
    };
  }, [shot]);

  async function read(bmp: ImageBitmap, z: Zone | null) {
    setFound(null);
    setNotice(null);
    setReading({ p: 0, step: "Lecture du texte" });
    try {
      const { readAddresses } = await import("@/lib/ocr/read");
      const r = await readAddresses(bmp, (p, step) => setReading({ p, step }), z ?? undefined);
      setText(r.text);
      if (r.found.length) {
        navigator.vibrate?.(60);
        setFound(r.found);
      } else {
        setNotice(
          z
            ? "Pas d'adresse valide dans la zone. Corrigez le texte lu ci-dessous, ou encadrez plus serré."
            : "Pas d'adresse valide reconnue. Encadrez l'adresse avec le doigt sur la photo, puis « Lire la zone ».",
        );
      }
    } catch {
      setNotice(
        navigator.onLine
          ? "Lecture impossible sur cet appareil."
          : "Pas de réseau : le lecteur de texte doit être téléchargé une première fois (environ 26 Mo), puis il fonctionne hors ligne.",
      );
    } finally {
      setReading(null);
    }
  }

  /** Photo choisie ou prise : QR code d'abord, sinon lecture du texte, et la photo reste affichée. */
  async function examine(blob: Blob) {
    setFound(null);
    setNotice("Recherche d'un QR code…");
    let bmp: ImageBitmap;
    try {
      bmp = await createImageBitmap(blob);
    } catch {
      setNotice("Image illisible.");
      return;
    }
    const decode = await getDecoder();
    const qr = await decode(bmp, bmp.width, bmp.height);
    if (qr && handle(qr)) {
      bmp.close();
      return;
    }
    setShot({ bmp, url: URL.createObjectURL(blob) });
    setZone(null);
    setText("");
    await read(bmp, null);
  }

  /** Photo depuis la caméra déjà ouverte : photo du capteur si le navigateur le permet, sinon image du flux vidéo. */
  async function capture() {
    const v = video.current;
    if (!v || v.readyState < 2) return;
    setNotice("Photo…");
    const t = track.current;
    if (t && window.ImageCapture) {
      try {
        const photo = await new window.ImageCapture(t).takePhoto();
        if (photo.size) return await examine(photo);
      } catch {
        // image du flux vidéo
      }
    }
    const c = document.createElement("canvas");
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext("2d")?.drawImage(v, 0, 0);
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.95));
    if (blob) await examine(blob);
  }

  /** Recherche à partir du texte lu : la partie sélectionnée si l'enquêteur en a sélectionné une. */
  function searchText() {
    const t = textRef.current;
    const part = t && t.selectionEnd > t.selectionStart ? t.value.slice(t.selectionStart, t.selectionEnd) : text;
    const a = addressesFromText(part)[0]?.address;
    onResult(a ?? part.replace(/\s+/g, ""));
  }

  const back = () => {
    setShot(null);
    setZone(null);
    setFound(null);
    setText("");
    setNotice(null);
    setStatus("start");
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Lire un QR code ou une capture"
      className="fixed inset-0 z-50 flex flex-col bg-black text-white"
    >
      <div className="flex items-center justify-between px-4 py-3">
        <span className="text-[15px] font-semibold">
          {shot ? "Lire l'adresse sur la photo" : "Lire un QR code ou une capture"}
        </span>
        <button
          type="button"
          onClick={onClose}
          className="flex size-11 items-center justify-center rounded-full bg-white/10 text-lg"
          aria-label="Fermer"
        >
          ✕
        </button>
      </div>

      {shot ? (
        <div className="flex shrink-0 flex-col items-center px-4">
          <p className="mb-2 text-center text-[12px] text-white/75">
            Encadrez l&apos;adresse avec le doigt, puis « Lire la zone ».
          </p>
          <ZonePicker url={shot.url} zone={zone} onZone={setZone} />
        </div>
      ) : (
        <div className="relative flex flex-1 items-center justify-center overflow-hidden">
          <video ref={video} playsInline muted className="absolute inset-0 size-full object-cover" />
          {status !== "nocam" && (
            <div className="relative size-64 max-h-[75vw] max-w-[75vw]" aria-hidden>
              <div className="absolute inset-0 rounded-3xl shadow-[0_0_0_100vmax_rgba(0,0,0,0.55)]" />
              {(
                [
                  "top-0 left-0 border-t-4 border-l-4 rounded-tl-3xl",
                  "top-0 right-0 border-t-4 border-r-4 rounded-tr-3xl",
                  "bottom-0 left-0 border-b-4 border-l-4 rounded-bl-3xl",
                  "bottom-0 right-0 border-b-4 border-r-4 rounded-br-3xl",
                ] as const
              ).map((c) => (
                <span key={c} className={`absolute size-10 border-white ${c}`} />
              ))}
              <span className="qr-sweep absolute inset-x-4 h-0.5 rounded-full bg-white/90 shadow-[0_0_12px_2px_rgba(255,255,255,0.6)]" />
            </div>
          )}
          {status === "nocam" && (
            <p className="relative max-w-xs px-6 text-center text-sm text-white/85">
              Caméra indisponible ou refusée. Autorisez la caméra pour ce site dans les réglages du navigateur, ou
              choisissez une photo.
            </p>
          )}
        </div>
      )}

      <div
        className={`${shot ? "min-h-0 flex-1" : "max-h-[55vh]"} space-y-3 overflow-y-auto px-4 pt-3 pb-[calc(env(safe-area-inset-bottom,0px)+16px)]`}
      >
        {reading ? (
          <div className="space-y-1.5" aria-live="polite">
            <p className="text-center text-[13px] text-white/85">
              {reading.step}… {Math.round(reading.p * 100)} %
            </p>
            <div className="h-1 overflow-hidden rounded-full bg-white/20">
              <div
                className="h-full bg-white transition-[width]"
                style={{ width: `${Math.round(reading.p * 100)}%` }}
              />
            </div>
          </div>
        ) : (
          notice && (
            <p aria-live="polite" className="text-center text-[13px] text-white/85">
              {notice}
            </p>
          )
        )}
        {!shot && !notice && !reading && (
          <p className="text-center text-[13px] text-white/85">
            {status === "scan"
              ? "Placez le QR code dans le cadre, ou prenez l'adresse écrite en photo."
              : status === "start"
                ? "Ouverture de la caméra…"
                : ""}
          </p>
        )}

        {found && found.length > 0 && (
          <div className="space-y-2">
            <p className="text-center text-[13px] text-white/85">
              {found.length > 1 ? `${found.length} adresses lues : touchez celle à consulter.` : "Adresse lue :"}
            </p>
            <ul className="space-y-2">
              {found.map((a) => (
                <li key={a.address}>
                  <button
                    type="button"
                    onClick={() => onResult(a.address)}
                    className="w-full rounded-xl bg-white px-3.5 py-3 text-left text-black transition-transform active:scale-[0.98]"
                  >
                    <span className="flex items-center justify-between gap-2 text-xs font-semibold">
                      <span className="inline-flex items-center gap-1.5">
                        <ChainIcon chain={a.chain} />
                        {CHAIN_LABELS[a.chain]}
                      </span>
                      <span className="font-normal text-black/60">Consulter →</span>
                    </span>
                    <span className="mono mt-1 block text-[13px] leading-snug break-all">{a.address}</span>
                    {(!a.verified || a.corrected) && (
                      <span className="mt-1 block text-[11px] text-[#8a6412]">
                        {!a.verified
                          ? "Adresse 0x sans contrôle intégré : comparez-la caractère par caractère avec l'image."
                          : "Caractères mal lus corrigés : la somme de contrôle de l'adresse confirme la correction."}
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {shot && !reading && text && (
          <div className="space-y-1.5">
            <label htmlFor="ocr-texte" className="block text-[12px] text-white/75">
              Texte lu : sélectionnez l&apos;adresse ou corrigez-la, puis « Rechercher ».
            </label>
            <textarea
              id="ocr-texte"
              ref={textRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={3}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              className="mono w-full rounded-xl border border-white/30 bg-white/10 p-2.5 text-[13px] leading-snug text-white outline-none focus:border-white"
            />
          </div>
        )}

        <input
          ref={file}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) void examine(f);
          }}
        />
        {shot ? (
          <>
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                className="bg-white text-black hover:bg-white/90"
                disabled={!zone || !!reading}
                onClick={() => zone && void read(shot.bmp, zone)}
              >
                Lire la zone
              </Button>
              <Button
                type="button"
                variant="outline"
                className="border-white/60 text-white hover:bg-white hover:text-black"
                disabled={!text.trim() || !!reading}
                onClick={searchText}
              >
                Rechercher
              </Button>
            </div>
            <div className="flex items-center justify-center gap-6 pt-1">
              <RoundButton label="Importer une autre photo" onClick={() => file.current?.click()}>
                <IconImage width={26} height={26} />
              </RoundButton>
              <RoundButton label="Revenir à la caméra" onClick={back}>
                <IconCamera width={26} height={26} />
              </RoundButton>
            </div>
          </>
        ) : (
          // Comme l'appareil photo du téléphone : déclencheur au centre, import à gauche.
          <div className="flex items-center justify-center gap-8 pt-1">
            <RoundButton label="Importer une photo ou une capture d'écran" onClick={() => file.current?.click()}>
              <IconImage width={26} height={26} />
            </RoundButton>
            {status === "scan" && (
              <>
                <button
                  type="button"
                  onClick={() => void capture()}
                  aria-label="Prendre l'adresse en photo"
                  title="Prendre l'adresse en photo"
                  className="flex size-[72px] items-center justify-center rounded-full bg-white text-black ring-4 ring-white/30 ring-offset-2 ring-offset-black transition-transform active:scale-95"
                >
                  <IconCamera width={32} height={32} />
                </button>
                <span className="size-14" aria-hidden />
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Photo avec cadre à tracer au doigt (ou à la souris). La zone est gardée en fractions de l'image,
 * indépendamment de la taille d'affichage.
 */
function ZonePicker({ url, zone, onZone }: { url: string; zone: Zone | null; onZone: (z: Zone | null) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const pos = (e: React.PointerEvent) => {
    const r = (box.current!.querySelector("img") ?? box.current!).getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)),
      y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)),
    };
  };
  const update = (e: React.PointerEvent) => {
    if (!start.current) return;
    const p = pos(e);
    const s = start.current;
    onZone({ x: Math.min(s.x, p.x), y: Math.min(s.y, p.y), w: Math.abs(p.x - s.x), h: Math.abs(p.y - s.y) });
  };
  return (
    <div
      ref={box}
      className="relative inline-block touch-none overflow-hidden rounded-lg select-none"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        start.current = pos(e);
        onZone(null);
      }}
      onPointerMove={update}
      onPointerUp={(e) => {
        update(e);
        start.current = null;
        if (zone && (zone.w < 0.02 || zone.h < 0.01)) onZone(null);
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- image locale (objet Blob), pas d'optimisation possible */}
      <img src={url} alt="Photo à lire" draggable={false} className="block max-h-[36vh] w-auto max-w-full rounded-lg" />
      {zone && (
        <span
          className="pointer-events-none absolute rounded-md border-2 border-white shadow-[0_0_0_100vmax_rgba(0,0,0,0.5)]"
          style={{
            left: `${zone.x * 100}%`,
            top: `${zone.y * 100}%`,
            width: `${zone.w * 100}%`,
            height: `${zone.h * 100}%`,
          }}
        />
      )}
    </div>
  );
}

/** Bouton rond à icône (importer, caméra) : le libellé est lu par les lecteurs d'écran et affiché au survol. */
function RoundButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="flex size-14 items-center justify-center rounded-full bg-white/15 text-white transition-transform hover:bg-white/25 active:scale-95"
    >
      {children}
    </button>
  );
}
