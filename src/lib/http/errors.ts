/** Erreurs typées, chacune avec un message en français destiné à l'écran. */

export class AppError extends Error {
  constructor(
    message: string,
    readonly httpStatus: number,
    readonly code: string,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class RateLimitedError extends AppError {
  constructor(
    readonly source: string,
    readonly retryAfterSeconds: number,
  ) {
    super(
      `La source « ${source} » limite le nombre de requêtes. Patientez environ ${retryAfterSeconds} s puis réessayez.`,
      429,
      "rate_limited",
    );
  }
}

/**
 * Les sources répondent souvent en anglais : leur message n'est jamais affiché tel quel.
 * Les cas connus sont traduits ; un message technique inconnu est remplacé par une formule française.
 */
export function frenchDetail(detail: string | undefined): string | undefined {
  if (!detail) return undefined;
  const d = detail.trim();
  const rules: [RegExp, string][] = [
    [
      /rate.?limit|too many requests|max (calls|rate)|frequency|throttl|quota/i,
      "limite de requêtes de la source atteinte",
    ],
    [
      /api.?key|apikey|unauthori[sz]ed|forbidden|invalid token|access denied/i,
      "clé d'accès absente, invalide ou refusée",
    ],
    [/paid|premium|upgrade|subscription|plan required|pro plan/i, "fonction réservée aux offres payantes de la source"],
    [/version.*not supported|not supported|unsupported/i, "format de donnée non pris en charge par la source"],
    [/time.?out|timed out|deadline/i, "délai de réponse dépassé"],
    [/not found|no record|does not exist|unknown (transaction|address)/i, "élément introuvable"],
    [
      /invalid (param|argument|address|request)|bad request|malformed/i,
      "requête refusée par la source (paramètre invalide)",
    ],
    [/internal|server error|unavailable|overloaded|service/i, "service momentanément indisponible"],
  ];
  for (const [re, fr] of rules) if (re.test(d)) return fr;
  // Phrase anglaise inconnue : on ne l'affiche pas.
  if (/\b(the|is|are|was|not|please|error|failed|request|with|your|this|of|to|and|cannot|could)\b/i.test(d))
    return "erreur technique signalée par la source";
  return d;
}

export class UpstreamError extends AppError {
  constructor(
    readonly source: string,
    readonly upstreamStatus: number | null,
    detail?: string,
  ) {
    super(
      upstreamStatus === 402
        ? `La source « ${source} » réserve ce réseau à ses abonnements payants (code 402) : il n'est pas consultable avec une clé gratuite. Vérifiez l'adresse sur l'explorateur public du réseau.`
        : upstreamStatus === 401 || upstreamStatus === 403
          ? `La source « ${source} » refuse l'accès (code ${upstreamStatus}) : clé API absente ou invalide.`
          : `La source « ${source} » n'a pas répondu correctement${upstreamStatus ? ` (code ${upstreamStatus})` : ""}${detail ? ` : ${frenchDetail(detail)}` : ""}. Réessayez plus tard.`,
      502,
      "upstream_error",
    );
  }
}

export class UpstreamNotFoundError extends AppError {
  constructor(readonly source: string) {
    super(`Élément introuvable auprès de « ${source} ».`, 404, "not_found");
  }
}

export class AuthError extends AppError {
  constructor(message = "Session expirée. Reconnectez-vous.") {
    super(message, 401, "unauthenticated");
  }
}

export class ValidationError extends AppError {
  constructor(message: string) {
    super(message, 400, "invalid_input");
  }
}
