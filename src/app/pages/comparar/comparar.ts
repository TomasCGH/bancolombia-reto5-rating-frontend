import { Component, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, forkJoin, map, Observable, of, startWith, switchMap } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { formatoFecha, formatoScore } from '../../core/formato';
import { Calificacion, EmpresaBusqueda, HistorialEmpresa, NombreRazon } from '../../core/models';
import { etiquetaGrupo, formatearRazon, infoRegla } from '../../core/rating';
import { BuscadorEmpresa } from '../../shared/buscador-empresa';
import { Franjas } from '../../shared/franjas';
import { Gauge } from '../../shared/gauge';
import { Migas } from '../../shared/migas';
import { RatingBadge } from '../../shared/rating-badge';

type Lado = {
  estado: 'vacio' | 'cargando' | 'ok' | 'no-existe' | 'error';
  datos: HistorialEmpresa | null;
};
const VACIO: Lado = { estado: 'vacio', datos: null };

/** Cuándo una razón es mejor: más alta o más baja. */
const MEJOR_ALTA: Record<NombreRazon, boolean> = {
  liquidez: true,
  endeudamiento: false,
  roa: true,
  margen_neto: true,
  margen_ebitda: true,
  cobertura_intereses: true,
  crecimiento_ventas: true,
};

@Component({
  selector: 'app-comparar',
  imports: [RouterLink, BuscadorEmpresa, Franjas, Gauge, Migas, RatingBadge],
  templateUrl: './comparar.html',
  styleUrl: './comparar.scss',
})
export class Comparar {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly ruta = inject(ActivatedRoute);

  /** Los NIT elegidos viven en la URL: /comparar?a=…&b=… (se puede compartir el enlace). */
  readonly a = input<string>();
  readonly b = input<string>();

  protected readonly migas = [{ texto: 'Inicio', ruta: '/' }, { texto: 'Comparar empresas' }];
  protected readonly ladoA = signal<Lado>(VACIO);
  protected readonly ladoB = signal<Lado>(VACIO);

  protected readonly fecha = formatoFecha;
  protected readonly puntaje = formatoScore;
  protected readonly info = infoRegla;
  protected readonly formato = formatearRazon;
  protected readonly grupo = etiquetaGrupo;

  protected readonly calA = computed(() => this.ladoA().datos?.historial[0] ?? null);
  protected readonly calB = computed(() => this.ladoB().datos?.historial[0] ?? null);
  protected readonly listo = computed(() => !!this.calA() && !!this.calB());
  protected readonly mismaEmpresa = computed(() => !!this.a() && this.a() === this.b());

  protected readonly metodologiasDistintas = computed(() => {
    const [x, y] = [this.calA(), this.calB()];
    return !!x && !!y && (x.metodologia !== y.metodologia || x.version !== y.version);
  });
  protected readonly diferencia = computed(() => {
    const [x, y] = [this.calA(), this.calB()];
    return x && y ? x.score - y.score : 0;
  });

  /** Una fila por regla que aparezca en alguna de las dos metodologías. */
  protected readonly reglas = computed(() => {
    const [x, y] = [this.calA(), this.calB()];
    if (!x || !y) return [];
    const nombres = [...new Set([...x.detalle.reglas, ...y.detalle.reglas].map((r) => r.nombre))];
    return nombres.map((nombre) => ({
      nombre,
      a: x.detalle.reglas.find((r) => r.nombre === nombre) ?? null,
      b: y.detalle.reglas.find((r) => r.nombre === nombre) ?? null,
    }));
  });

  protected readonly razones = computed(() => {
    const [x, y] = [this.calA(), this.calB()];
    if (!x || !y) return [];
    return (Object.keys(MEJOR_ALTA) as NombreRazon[]).map((nombre) => {
      const va = x.detalle.razones[nombre];
      const vb = y.detalle.razones[nombre];
      let mejor: 'a' | 'b' | null = null;
      if (va !== null && vb !== null && va !== vb)
        mejor = va > vb === MEJOR_ALTA[nombre] ? 'a' : 'b';
      return { nombre, a: va, b: vb, mejor };
    });
  });

  constructor() {
    toObservable(computed(() => ({ a: this.a(), b: this.b() })))
      .pipe(
        switchMap(({ a, b }) =>
          forkJoin({ a: this.traer(a, 'a'), b: this.traer(b, 'b') }).pipe(startWith(null)),
        ),
        takeUntilDestroyed(),
      )
      .subscribe(() => undefined);
  }

  /** Pide el historial de un NIT y publica el estado de ese lado (cargando → ok / no existe / error). */
  private traer(nit: string | undefined, lado: 'a' | 'b'): Observable<void> {
    const destino = lado === 'a' ? this.ladoA : this.ladoB;
    if (!nit) {
      destino.set(VACIO);
      return of(undefined);
    }
    destino.set({ estado: 'cargando', datos: null });
    return this.api.historial(nit).pipe(
      map((datos): Lado => ({ estado: 'ok', datos })),
      catchError((e) =>
        of<Lado>({ estado: e?.status === 404 ? 'no-existe' : 'error', datos: null }),
      ),
      map((l) => {
        destino.set(l);
      }),
    );
  }

  protected elegir(lado: 'a' | 'b', e: EmpresaBusqueda): void {
    this.navegar({ [lado]: e.nit });
  }

  protected quitar(lado: 'a' | 'b'): void {
    this.navegar({ [lado]: null });
  }

  protected intercambiar(): void {
    this.navegar({ a: this.b() ?? null, b: this.a() ?? null });
  }

  protected mayor(x: Calificacion | null, y: Calificacion | null): boolean {
    return !!x && !!y && x.score > y.score;
  }

  private navegar(queryParams: Record<string, string | null>): void {
    void this.router.navigate([], {
      relativeTo: this.ruta,
      queryParams,
      queryParamsHandling: 'merge',
    });
  }
}
