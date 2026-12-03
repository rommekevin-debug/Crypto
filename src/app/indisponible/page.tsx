import Link from "next/link";

export default async function Indisponible({ searchParams }: PageProps<"/indisponible">) {
  const { raison } = await searchParams;
  const config = raison === "configuration";
  return (
    <div className="space-y-4 pt-6">
      <h1 className="text-xl font-semibold">{config ? "Configuration incomplète" : "Base de données en veille"}</h1>
      {config ? (
        <p>
          Les variables d&apos;environnement SUPABASE_URL et SUPABASE_ANON_KEY ne sont pas définies dans Vercel. Voir le README, étape
          « Variables d&apos;environnement ».
        </p>
      ) : (
        <>
          <p>La base de données Supabase ne répond pas.</p>
          <p>
            Un projet Supabase gratuit est <strong>mis en pause après 7 jours d&apos;inactivité</strong>. Pour le réactiver : ouvrez
            supabase.com, connectez-vous, sélectionnez le projet puis « Restore project ». Comptez quelques minutes.
          </p>
        </>
      )}
      <Link className="inline-block rounded-md border border-border px-4 py-2" href="/recherche">
        Réessayer
      </Link>
    </div>
  );
}
