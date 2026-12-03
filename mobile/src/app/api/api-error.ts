import { HttpErrorResponse } from '@angular/common/http';
import { t } from '../i18n/i18n';

/**
 * Perché una chiamata al backend non è andata a buon fine. Serve alla UI per dire cosa fare, non per mostrare
 * il testo del server: i messaggi del backend sono in italiano ma tecnici.
 */
export type ApiErrorKind =
  | 'not-configured'
  | 'not-paired'
  | 'offline'
  | 'unauthorized'
  | 'rejected'
  | 'disabled'
  | 'server';

export class ApiError extends Error {
  constructor(
    readonly kind: ApiErrorKind,
    readonly status?: number,
  ) {
    super(kind);
    this.name = 'ApiError';
  }
}

/** Traduce un errore HTTP. `registration` = la chiamata è la registrazione: lì un 404 vuol dire «disattivata». */
export function toApiError(error: unknown, registration = false): ApiError {
  if (error instanceof ApiError) {
    return error;
  }
  if (error instanceof HttpErrorResponse) {
    switch (error.status) {
      case 0:
        return new ApiError('offline');
      case 400:
        return new ApiError('rejected', 400);
      case 401:
        return new ApiError('unauthorized', 401);
      case 404:
        return new ApiError(registration ? 'disabled' : 'server', 404);
      default:
        return new ApiError('server', error.status);
    }
  }
  return new ApiError('server');
}

/** What to do, in the current language (docs/adr/0054). */
export function describeApiError(kind: ApiErrorKind): string {
  return t(`api.error.${kind}`);
}
