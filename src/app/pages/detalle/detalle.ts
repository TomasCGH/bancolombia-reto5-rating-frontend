import { Component, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, map, of, startWith, switchMap } from 'rxjs';
import { ApiService } from '../../core/api.service';
import {
  abreviarHash,
  formatoFecha,
  formatoPorcentaje,
  formatoScore,
  formatoVeces,
} from '../../core/formato';
import { graficoHistorial } from '../../core/graficos';
import { HistorialEmpresa, Regla } from '../../core/models';
import { etiquetaGrupo, infoRegla } from '../../core/rating';
import { ChartComponent } from '../../shared/chart';
import { EstadoError } from '../../shared/estado-error';
import { Gauge } from '../../shared/gauge';
import { RatingBadge } from '../../shared/rating-badge';

type Estado = 'cargando' | 'ok' | 'no-existe' | 'error';

@Component({
  selector: 'app-detalle',
  imports: [RouterLink, ChartComponent, EstadoError, Gauge, RatingBadge],
  templateUrl: './detalle.html',
  styleUrl: './detalle.scss',
})
export class Detalle {
  private readonly api = inject(ApiService);

  /** Llega desde la ruta /empresas/:nit (withComponentInputBinding). */
  readonly nit = input.required<string>();

  protected readonly estado = signal<Estado>('cargando');
  protected readonly datos = signal<HistorialEmpresa | null>(null);
  protected readonly copiado = signal(false);
  private readonly reintento = signal(0);

  protected readonly vigente = computed(() => this.datos()?.historial[0] ?? null);
  protected readonly grupo = computed(() =>
    this.vigente() ? etiquetaGrupo(this.vigente()!.rating) : '',
  );
  protected readonly graficoDelHistorial = computed(() =>
    this.datos() && this.datos()!.historial.length > 1
      ? graficoHistorial(this.datos()!.historial)
      : null,
  );
  /** Razones calculadas que la metodología usada no puntúa (se muestran aparte, solo como contexto). */
  protected readonly razones = computed(() => {
    const v = this.vigente();
    if (!v) return [];
    const usadas = new Set(v.detalle.reglas.map((r) => r.nombre));
    return Object.entries(v.detalle.razones).map(([nombre, valor]) => ({
      nombre,
      valor,
      puntuada: usadas.has(nombre),
    }));
  });

  protected readonly fecha = formatoFecha;
  protected readonly puntaje = formatoScore;
  protected readonly hash = abreviarHash;
  protected readonly info = infoRegla;

  constructor() {
    toObservable(computed(() => ({ nit: this.nit(), r: this.reintento() })))
      .pipe(
        switchMap(({ nit }) =>
          this.api.historial(nit).pipe(
            map((d) => ({ estado: 'ok' as Estado, d })),
            catchError((e) =>
              of({ estado: (e?.status === 404 ? 'no-existe' : 'error') as Estado, d: null }),
            ),
            startWith({ estado: 'cargando' as Estado, d: null }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe(({ estado, d }) => {
        this.estado.set(estado);
        this.datos.set(d);
      });
  }

  protected formatoValor(r: Regla): string {
    if (r.valor === null) return 'Sin dato';
    return infoRegla(r.nombre).formato === 'porcentaje'
      ? formatoPorcentaje(r.valor)
      : formatoVeces(r.valor);
  }

  protected formatoRazon(nombre: string, valor: number | null): string {
    if (valor === null) return 'Sin dato';
    return infoRegla(nombre).formato === 'porcentaje'
      ? formatoPorcentaje(valor)
      : formatoVeces(valor);
  }

  /** Color de la barra según qué parte de los puntos posibles obtuvo (siempre acompañado del número). */
  protected colorBarra(r: Regla): string {
    const parte = r.maximo ? r.puntos / r.maximo : 0;
    return parte >= 0.67 ? '#0b7a5a' : parte >= 0.34 ? '#e0b400' : '#cf3f2f';
  }

  protected async copiarHuella(): Promise<void> {
    const v = this.vigente();
    if (!v) return;
    try {
      await navigator.clipboard.writeText(v.input_hash);
      this.copiado.set(true);
      setTimeout(() => this.copiado.set(false), 2000);
    } catch {
      /* sin permiso para el portapapeles: la huella completa sigue visible en la página */
    }
  }

  protected reintentar(): void {
    this.reintento.update((n) => n + 1);
  }
}
