import { InjectionToken } from '@angular/core';

/**
 * URL base del backend. Por defecto apunta al servidor local (`python3 -m web.server --port 8000`).
 * Para cambiarla sin tocar el código, define `window.RATING_API_URL` antes de arrancar la app.
 */
export const API_URL = new InjectionToken<string>('API_URL', {
  providedIn: 'root',
  factory: () =>
    (globalThis as { RATING_API_URL?: string }).RATING_API_URL ?? 'http://localhost:8000',
});
