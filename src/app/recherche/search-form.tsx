"use client";

import { addressRef, detectAddress } from "@/lib/chains/detect";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { IconCheck, IconSearch } from "@/components/ui/icons";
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
    if (result?.ok) window.location.assign(`/adresse#${addressRef(result.chain, result.address)}`);
  }

  return (
    <form onSubmit={submit} noValidate>
      <label htmlFor="q" className="sr-only">
        Adresse
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <IconSearch className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="q"
            name="q"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Coller une adresse"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            autoComplete="off"
            className="mono min-h-13 pl-11 text-[15px] shadow-sm"
            aria-describedby="detect"
          />
        </div>
        <Button type="submit" className="min-h-13 px-6">
          Consulter
        </Button>
      </div>
      <div id="detect" aria-live="polite" className="mt-2 min-h-5 text-[13px]">
        {result?.ok && (
          <span className="inline-flex items-center gap-1.5 text-in">
            <IconCheck width={16} height={16} strokeWidth={2.25} /> {ADDRESS_KIND_LABELS[result.kind]}
            {result.kind === "evm" && <span className="text-muted-foreground"> — réseau à choisir sur la fiche</span>}
          </span>
        )}
        {result && !result.ok && (submitted || value.trim().length >= 25) && <span className="text-destructive">{result.error}</span>}
      </div>
    </form>
  );
}
