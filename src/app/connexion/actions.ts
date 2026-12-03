"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createSessionToken, passwordMatches, SESSION_COOKIE, SESSION_TTL_SECONDS, tooManyAttempts } from "@/lib/auth/session";
import { getEnv } from "@/lib/env";

export interface LoginState {
  error: string | null;
}

export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || "inconnu";
  if (tooManyAttempts(ip)) {
    return { error: "Trop de tentatives. Réessayez dans 15 minutes." };
  }
  const env = getEnv();
  if (env.APP_PASSWORD === null) redirect("/recherche");
  const given = String(form.get("password") ?? "");
  if (!passwordMatches(env.APP_SECRET, env.APP_PASSWORD, given)) {
    await new Promise((r) => setTimeout(r, 500)); // ralentit les essais en série
    return { error: "Mot de passe incorrect." };
  }
  (await cookies()).set(SESSION_COOKIE, createSessionToken(env.APP_SECRET), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
  redirect("/recherche");
}

export async function logout(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/connexion");
}
