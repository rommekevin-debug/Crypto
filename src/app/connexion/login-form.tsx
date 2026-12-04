"use client";

import { useActionState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { login, type LoginState } from "./actions";

const initial: LoginState = { error: null };

export function LoginForm() {
  const [state, action, pending] = useActionState(login, initial);
  // Page de connexion (après « Quitter » ou session expirée) : on efface les copies de pages du mode hors ligne.
  useEffect(() => {
    navigator.serviceWorker?.controller?.postMessage("kf-clear");
  }, []);
  return (
    <form action={action} className="space-y-3">
      <label className="block text-sm font-medium" htmlFor="password">
        Mot de passe
      </label>
      <Input id="password" name="password" type="password" autoComplete="current-password" required />
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Vérification…" : "Se connecter"}
      </Button>
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
    </form>
  );
}
