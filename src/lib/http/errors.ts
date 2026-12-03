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
          : `La source « ${source} » n'a pas répondu correctement${upstreamStatus ? ` (code ${upstreamStatus})` : ""}${detail ? ` : ${detail}` : ""}. Réessayez plus tard.`,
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
