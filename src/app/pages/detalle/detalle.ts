import { Component, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, map, of, startWith, switchMap } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { abreviarHash, formatoFecha, formatoScore } from '../../core/formato';
import { graficoHistorial } from '../../core/graficos';
import { HistorialEmpresa, Regla } from '../../core/models';
import { etiquetaGrupo, formatearRazon, infoRegla } from '../../core/rating';
import { ChartComponent } from '../../shared/chart';
import { EstadoError } from '../../shared/estado-error';
import { Franjas } from '../../shared/franjas';
import { Gauge } from '../../shared/gauge';
import { Migas } from '../../shared/migas';
import { RatingBadge } from '../../shared/rating-badge';
import { Simulador } from '../../shared/simulador';

type Estado = 'cargando' | 'ok' | 'no-existe' | 'error';
export type Vista = 'porque' | 'simulador' | 'trazabilidad' | 'historial';

export const VISTAS: { id: Vista; texto: string }[] = [
  { id: 'porque', texto: 'Por qué este rating' },
  { id: 'simulador', texto: 'Simulador' },
  { id: 'trazabilidad', texto: 'Trazabilidad' },
  { id: 'historial', texto: 'Historial' },
];

@Component({
  selector: 'app-detalle',
  imports: [RouterLink, ChartComponent, EstadoError, Franjas, Gauge, Migas, RatingBadge, Simulador],
  templateUrl: './detalle.html',
  styleUrl: './detalle.scss',
})
export class Detalle {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly ruta = inject(ActivatedRoute);

  /** Llegan desde la URL: /empresas/:nit?vista=simulador (withComponentInputBinding). */
  readonly nit = input.required<string>();
  readonly vista = input<string>();

  protected readonly vistas = VISTAS;
  protected readonly tab = computed<Vista>(
    () => VISTAS.find((v) => v.id === this.vista())?.id ?? 'porque',
  );

  protected readonly estado = signal<Estado>('cargando');
  protected readonly datos = signal<HistorialEmpresa | null>(null);
  protected readonly copiado = signal(false);
  private readonly reintento = signal(0);

  protected readonly vigente = computed(() => this.datos()?.historial[0] ?? null);
  protected readonly grupo = computed(() =>
    this.vigente() ? etiquetaGrupo(this.vigente()!.rating) : '',
  );
  protected readonly migas = computed(() => [
    { texto: 'Inicio', ruta: '/' },
    { texto: 'Empresas', ruta: '/empresas' },
    { texto: this.datos()?.empresa.razon_social ?? this.nit() },
  ]);
  protected readonly graficoDelHistorial = computed(() =>
    this.datos() && this.datos()!.historial.length > 1
      ? graficoHistorial(this.datos()!.historial)
      : null,
  );
  /** Razones calculadas, marcando cuáles puntúa la metodología usada (las demás son solo contexto). */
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
  protected readonly formatoRazon = formatearRazon;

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
    return formatearRazon(r.nombre, r.valor);
  }

  /** Color de la barra según qué parte de los puntos posibles obtuvo (siempre junto al número). */
  protected colorBarra(r: Regla): string {
    const parte = r.maximo ? r.puntos / r.maximo : 0;
    return parte >= 0.67 ? '#00a878' : parte >= 0.34 ? '#e0b400' : '#d64533';
  }

  protected cambiarVista(id: Vista): void {
    void this.router.navigate([], {
      relativeTo: this.ruta,
      queryParams: { vista: id === 'porque' ? null : id },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  /** Flechas izquierda/derecha entre pestañas, como en cualquier lista de pestañas accesible. */
  protected teclado(evento: KeyboardEvent): void {
    const pasos = { ArrowRight: 1, ArrowLeft: -1 } as Record<string, number>;
    const paso = pasos[evento.key];
    if (!paso) return;
    evento.preventDefault();
    const actual = VISTAS.findIndex((v) => v.id === this.tab());
    const siguiente = VISTAS[(actual + paso + VISTAS.length) % VISTAS.length];
    this.cambiarVista(siguiente.id);
    setTimeout(() => document.getElementById('tab-' + siguiente.id)?.focus());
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
