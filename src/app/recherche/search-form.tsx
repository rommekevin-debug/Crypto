"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { detectAddress } from "@/lib/chains/detect";
import { ADDRESS_KIND_LABELS } from "@/lib/chains/types";

export function SearchForm() {
  const [value, setValue] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const result = useMemo(() => (value.trim() ? detectAddress(value) : null), [value]);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // Valeur lue dans le champ lui-même : fonctionne même si l'adresse a été collée avant le chargement complet de la page.
    const raw = (e.currentTarget.elements.namedItem("q") as HTMLInputElement | null)?.value ?? value;
    const result = detectAddress(raw);
    setValue(raw);
    setSubmitted(true);
    // Chargement complet volontaire : la page /adresse relit l'adresse après « # » à chaque ouverture.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    if (result?.ok) window.location.assign(`/adresse#${result.address}`);
  }

  return (
    <form onSubmit={submit} className="space-y-3" noValidate>
      <label htmlFor="q" className="sr-only">
        Adresse
      </label>
      <Input
        id="q"
        name="q"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Coller une adresse (bc1…, 0x…, T…)"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        autoComplete="off"
        className="mono"
        aria-describedby="detect"
      />
      <div id="detect" aria-live="polite" className="min-h-5 text-sm">
        {result?.ok && <span className="text-in">✓ {ADDRESS_KIND_LABELS[result.kind]}</span>}
        {result && !result.ok && (submitted || value.trim().length >= 25) && (
          <span className="text-destructive">{result.error}</span>
        )}
      </div>
      <Button type="submit" className="w-full">
        Consulter
      </Button>
    </form>
  );
}
