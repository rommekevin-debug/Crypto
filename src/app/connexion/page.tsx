import { redirect } from "next/navigation";
import { isPasswordProtected } from "@/lib/env";
import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";

export default function ConnexionPage() {
  if (!isPasswordProtected()) redirect("/recherche");
  return (
    <div className="mx-auto max-w-sm space-y-4 pt-6">
      <h1 className="text-xl font-semibold">Connexion</h1>
      <p className="text-sm text-muted-foreground">Accès réservé. La session reste ouverte 7 jours sur cet appareil.</p>
      <LoginForm />
    </div>
  );
}
