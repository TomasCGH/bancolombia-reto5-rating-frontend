import { HttpInterceptorFn } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { finalize } from 'rxjs';

/** Cuenta las cargas en curso (peticiones al backend y navegación entre pantallas). */
@Injectable({ providedIn: 'root' })
export class CargaService {
  private readonly pendientes = signal(0);
  readonly activa = computed(() => this.pendientes() > 0);

  inicio(): void {
    this.pendientes.update((n) => n + 1);
  }
  fin(): void {
    this.pendientes.update((n) => Math.max(0, n - 1));
  }
}

/** Avisa a CargaService al empezar y al terminar cada petición HTTP (con éxito o con error). */
export const cargaInterceptor: HttpInterceptorFn = (req, next) => {
  const carga = inject(CargaService);
  carga.inicio();
  return next(req).pipe(finalize(() => carga.fin()));
};
