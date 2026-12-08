import { HttpErrorResponse } from '@angular/common/http';

/** Turns any API error (plain text, { message }, ProblemDetails, validation errors) into readable text. */
export function apiErrorMessage(err: unknown, fallback: string): string {
  if (!(err instanceof HttpErrorResponse)) return fallback;
  if (err.status === 0) return 'Cannot reach the API. Is the backend running on http://localhost:5204?';
  if (err.status === 403) return 'You are not allowed to do that.';
  const body = err.error;
  if (typeof body === 'string' && body.trim()) return body;
  if (body?.errors) return Object.values(body.errors as Record<string, string[]>).flat().join(' ');
  return body?.message || body?.detail || body?.title || fallback;
}
