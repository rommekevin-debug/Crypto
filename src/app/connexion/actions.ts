"use server";

import { z } from "zod";
import { getEnv } from "@/lib/env";
import { createSupabaseServer, isEmailAllowed } from "@/lib/supabase/server";

export interface LoginState {
  status: "idle" | "sent" | "error";
  message: string;
}

const emailSchema = z.string().trim().toLowerCase().email("Adresse e-mail invalide.");

export async function sendMagicLink(_prev: LoginState, form: FormData): Promise<LoginState> {
  const parsed = emailSchema.safeParse(form.get("email"));
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0].message };
  const email = parsed.data;
  // Même réponse que l'e-mail soit autorisé ou non : on ne révèle pas la liste.
  const sent: LoginState = {
    status: "sent",
    message: "Si cette adresse est autorisée, un lien de connexion vient d'être envoyé. Ouvrez-le sur ce téléphone.",
  };
  if (!isEmailAllowed(email)) return sent;
  try {
    const supabase = await createSupabaseServer();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${getEnv().SITE_URL}/auth/callback`, shouldCreateUser: false },
    });
    if (error) {
      if (error.status === 429) {
        return {
          status: "error",
          message:
            "Trop d'envois de liens. Le service d'e-mail gratuit de Supabase est limité (2 e-mails par heure par défaut) : patientez puis réessayez.",
        };
      }
      if (error.status === undefined || error.status === 0 || error.status >= 500) {
        return {
          status: "error",
          message: "La base de données ne répond pas (projet Supabase peut-être en pause après 7 jours d'inactivité). Réactivez-le sur supabase.com.",
        };
      }
      return { status: "error", message: "Envoi impossible. Vérifiez la configuration Supabase (voir README)." };
    }
  } catch {
    return { status: "error", message: "La base de données ne répond pas. Réactivez le projet sur supabase.com." };
  }
  return sent;
}
