import { HttpErrorResponse } from '@angular/common/http';

export function toUiError(error: unknown, fallback: string): string {
  if (error instanceof HttpErrorResponse) {
    const body = error.error as { detail?: string; message?: string; title?: string } | null;
    if (typeof body?.detail === 'string') return body.detail;
    if (typeof body?.message === 'string') return body.message;
    if (typeof body?.title === 'string') return body.title;
    if (error.status === 0) return 'Backend non raggiungibile. Verifica che Spring Boot sia avviato su localhost:8080.';
    if (error.status === 401) return 'Sessione non valida o scaduta. Effettua nuovamente il login.';
    if (error.status === 403) return 'Non hai i permessi necessari per eseguire questa operazione.';
    if (error.status === 404) return 'La risorsa richiesta non è stata trovata.';
  }
  return fallback;
}
