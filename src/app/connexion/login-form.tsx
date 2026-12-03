"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { type LoginState, sendMagicLink } from "./actions";

const initial: LoginState = { status: "idle", message: "" };

export function LoginForm() {
  const [state, action, pending] = useActionState(sendMagicLink, initial);
  return (
    <form action={action} className="space-y-3">
      <label className="block text-sm font-medium" htmlFor="email">
        Adresse e-mail
      </label>
      <Input id="email" name="email" type="email" autoComplete="email" inputMode="email" required />
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Envoi…" : "Recevoir un lien de connexion"}
      </Button>
      {state.status !== "idle" && (
        <p role="status" className={state.status === "error" ? "text-sm text-destructive" : "text-sm text-in"}>
          {state.message}
        </p>
      )}
    </form>
  );
}
