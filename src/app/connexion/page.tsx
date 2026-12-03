import { LoginForm } from "./login-form";

const ERRORS: Record<string, string> = {
  lien: "Lien invalide ou expiré. Demandez-en un nouveau.",
  navigateur:
    "Ce lien doit être ouvert dans le navigateur qui l'a demandé. Demandez un nouveau lien depuis le navigateur où vous l'ouvrirez (ou configurez le modèle d'e-mail, voir README).",
  interdit: "Ce compte n'est pas autorisé à utiliser l'outil.",
};

export default async function ConnexionPage({ searchParams }: PageProps<"/connexion">) {
  const { erreur } = await searchParams;
  const err = typeof erreur === "string" ? ERRORS[erreur] : undefined;
  return (
    <div className="mx-auto max-w-sm space-y-4 pt-6">
      <h1 className="text-xl font-semibold">Connexion</h1>
      <p className="text-sm text-muted-foreground">Saisissez votre adresse e-mail : vous recevrez un lien de connexion.</p>
      {err && <p className="rounded-md border border-destructive p-3 text-sm text-destructive">{err}</p>}
      <LoginForm />
    </div>
  );
}
