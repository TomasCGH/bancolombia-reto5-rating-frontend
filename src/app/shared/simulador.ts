import { Component, computed, inject, input, signal } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { catchError, debounceTime, filter, of, switchMap } from 'rxjs';
import { ApiService } from '../core/api.service';
import { formatoScore } from '../core/formato';
import {
  MetodologiaInfo,
  NombreRazon,
  Rating,
  Razones,
  RazonesSimuladas,
  ReglaMetodologia,
  Simulacion,
} from '../core/models';
import { formatearRazon, infoRegla } from '../core/rating';
import { Gauge } from './gauge';
import { RatingBadge } from './rating-badge';

interface Limites {
  min: number;
  max: number;
  step: number;
  /** Fondo del control: gris = 0 puntos, amarillo = puntos parciales, verde = puntos completos. */
  fondo: string;
  mejorAlto: boolean;
}

/**
 * Simulador: «¿y si los números fueran otros?». Cada control es una razón financiera; el backend
 * recalcula score y rating con la misma metodología de la empresa. No guarda nada.
 */
@Component({
  selector: 'app-simulador',
  imports: [Gauge, RatingBadge],
  templateUrl: './simulador.html',
  styleUrl: './simulador.scss',
})
export class Simulador {
  private readonly api = inject(ApiService);

  readonly codigo = input.required<string>();
  readonly version = input.required<number>();
  readonly razones = input.required<Razones>();
  readonly scoreReal = input.required<number>();
  readonly ratingReal = input.required<Rating>();

  protected readonly metodologia = signal<MetodologiaInfo | null>(null);
  protected readonly valores = signal<RazonesSimuladas | null>(null);
  protected readonly resultado = signal<Simulacion | null>(null);
  protected readonly estado = signal<'cargando' | 'ok' | 'error'>('cargando');

  protected readonly info = infoRegla;
  protected readonly puntaje = formatoScore;
  protected readonly formato = formatearRazon;

  protected readonly delta = computed(
    () => (this.resultado()?.score ?? this.scoreReal()) - this.scoreReal(),
  );
  protected readonly cambioRating = computed(
    () => !!this.resultado() && this.resultado()!.rating !== this.ratingReal(),
  );
  protected readonly modificado = computed(() => {
    const v = this.valores();
    if (!v) return false;
    return (Object.keys(v) as NombreRazon[]).some((k) => v[k] !== this.valorInicial(k));
  });

  constructor() {
    // 1) cargar la metodología de la empresa (reglas y umbrales)
    toObservable(computed(() => ({ c: this.codigo(), v: this.version() })))
      .pipe(
        switchMap(({ c, v }) =>
          this.api.metodologias().pipe(
            catchError(() => of(null)),
            switchMap((lista) => of(lista?.find((m) => m.codigo === c && m.version === v) ?? null)),
          ),
        ),
      )
      .subscribe((m) => {
        this.metodologia.set(m);
        this.estado.set(m ? 'cargando' : 'error');
        if (m) this.restablecer();
      });

    // 2) cada cambio de un control pide un cálculo nuevo (con una pausa corta mientras arrastras)
    toObservable(computed(() => (this.metodologia() && this.valores() ? this.valores() : null)))
      .pipe(
        filter((v): v is RazonesSimuladas => v !== null),
        debounceTime(120),
        switchMap((v) =>
          this.api.simular(this.codigo(), this.version(), v).pipe(catchError(() => of(null))),
        ),
      )
      .subscribe((r) => {
        this.resultado.set(r);
        this.estado.set(r ? 'ok' : 'error');
      });
  }

  /** Los valores reales de la empresa, acotados al rango del control (los puntos no cambian: la regla satura). */
  private valorInicial(nombre: NombreRazon): number | null {
    const real = this.razones()[nombre];
    const regla = this.metodologia()?.reglas.find((r) => r.nombre === nombre);
    if (real === null || !regla) return real;
    const l = this.limites(regla);
    return Math.min(l.max, Math.max(l.min, real));
  }

  protected restablecer(): void {
    const inicial = {} as RazonesSimuladas;
    for (const k of Object.keys(this.razones()) as NombreRazon[]) inicial[k] = this.valorInicial(k);
    this.valores.set(inicial);
  }

  protected cambiar(nombre: string, valor: number): void {
    if (Number.isNaN(valor)) return;
    this.valores.update((v) => ({ ...v!, [nombre]: valor }));
  }

  protected limites(r: ReglaMetodologia): Limites {
    const lo = Math.min(r.malo, r.bueno);
    const hi = Math.max(r.malo, r.bueno);
    const span = hi - lo;
    const step = infoRegla(r.nombre).formato === 'porcentaje' ? 0.005 : 0.05;
    const redondo = (n: number) => Math.round(n * 1e6) / 1e6;
    const min = redondo(Math.floor((lo - span * 0.6) / step) * step);
    const max = redondo(Math.ceil((hi + span * 0.6) / step) * step);
    const pos = (x: number) => ((x - min) / (max - min)) * 100;
    const mejorAlto = r.bueno > r.malo;
    const [a, b] = [pos(lo), pos(hi)];
    const [izq, der] = mejorAlto ? ['#ebebea', '#00cc8d'] : ['#00cc8d', '#ebebea'];
    const fondo = `linear-gradient(90deg, ${izq} 0 ${a}%, #ffdf00 ${a}% ${b}%, ${der} ${b}% 100%)`;
    return { min, max, step, fondo, mejorAlto };
  }

  protected valorActual(nombre: string): number {
    return this.valores()?.[nombre as NombreRazon] ?? 0;
  }

  protected sinDato(nombre: string): boolean {
    return this.valores()?.[nombre as NombreRazon] === null;
  }
}
