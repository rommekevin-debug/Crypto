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
      `La source « ${source} » n'a pas répondu correctement${upstreamStatus ? ` (code ${upstreamStatus})` : ""}${detail ? ` : ${detail}` : ""}. Réessayez plus tard.`,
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

export class DbUnavailableError extends AppError {
  constructor(detail?: string) {
    super(
      "La base de données ne répond pas. Un projet Supabase gratuit est mis en pause après 7 jours d'inactivité : ouvrez supabase.com, sélectionnez le projet puis « Restore project », attendez quelques minutes et réessayez." +
        (detail ? ` (détail : ${detail})` : ""),
      503,
      "db_unavailable",
    );
  }
}

export class AuthError extends AppError {
  constructor(message = "Session expirée ou absente. Reconnectez-vous.") {
    super(message, 401, "unauthenticated");
  }
}

export class ValidationError extends AppError {
  constructor(message: string) {
    super(message, 400, "invalid_input");
  }
}
