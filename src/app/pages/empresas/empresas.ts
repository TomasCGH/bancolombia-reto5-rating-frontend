import { Component, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  Observable,
  Subject,
  catchError,
  debounceTime,
  distinctUntilChanged,
  map,
  of,
  startWith,
  switchMap,
} from 'rxjs';
import { ApiService } from '../../core/api.service';
import { formatoEntero, formatoScore } from '../../core/formato';
import { Rating } from '../../core/models';
import { INFO_RATING, ORDEN_RATING } from '../../core/rating';
import { EstadoError } from '../../shared/estado-error';
import { Migas } from '../../shared/migas';
import { RatingBadge } from '../../shared/rating-badge';

const TAMANO_PAGINA = 20;
const SECTORES_POR_DEFECTO = ['AGRO', 'COMERCIO', 'CONSTRUCCION', 'MANUFACTURA', 'SERVICIOS'];

interface Fila {
  nit: string;
  razon_social: string;
  sector: string;
  tamano: string;
  score: number | null;
  rating: Rating | null;
}
interface Vista {
  estado: 'cargando' | 'ok' | 'error';
  filas: Fila[];
  total: number;
  modo: 'lista' | 'busqueda';
}
interface Parametros {
  q: string;
  sector: string;
  rating: string;
  orden: 'mejor' | 'peor';
  pagina: number;
}

@Component({
  selector: 'app-empresas',
  imports: [RouterLink, RatingBadge, EstadoError, Migas],
  templateUrl: './empresas.html',
  styleUrl: './empresas.scss',
})
export class Empresas {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly ruta = inject(ActivatedRoute);

  // Los query params de la URL llegan como inputs (withComponentInputBinding).
  readonly q = input<string>();
  readonly sector = input<string>();
  readonly rating = input<string>();
  readonly orden = input<string>();
  readonly pagina = input<string>();

  protected readonly ratings = ORDEN_RATING;
  protected readonly colorRating = (r: Rating) => INFO_RATING[r].color;
  protected readonly entero = formatoEntero;
  protected readonly puntaje = formatoScore;
  protected readonly tamanoPagina = TAMANO_PAGINA;
  protected readonly migas = [{ texto: 'Inicio', ruta: '/' }, { texto: 'Empresas' }];

  protected readonly parametros = computed<Parametros>(() => ({
    q: (this.q() ?? '').trim(),
    sector: (this.sector() ?? '').toUpperCase(),
    rating: (this.rating() ?? '').toUpperCase(),
    orden: this.orden() === 'peor' ? 'peor' : 'mejor',
    pagina: Math.max(1, Number(this.pagina()) || 1),
  }));
  protected readonly hayFiltros = computed(() => {
    const p = this.parametros();
    return !!(p.q || p.sector || p.rating || p.orden === 'peor');
  });

  /** CSV con los mismos filtros de sector, rating y orden (la búsqueda por texto no se aplica al CSV). */
  protected readonly urlCsv = computed(() => {
    const p = this.parametros();
    return this.api.urlExportacion({ sector: p.sector, rating: p.rating, orden: p.orden });
  });

  private readonly reintento = signal(0);
  protected readonly vista = toSignal(
    toObservable(computed(() => ({ p: this.parametros(), r: this.reintento() }))).pipe(
      switchMap(({ p }) => this.cargar(p)),
    ),
    { initialValue: { estado: 'cargando', filas: [], total: 0, modo: 'lista' } as Vista },
  );

  protected readonly sectores = toSignal(
    this.api.resumen().pipe(
      map((r) => r.por_sector.map((s) => s.sector).sort()),
      catchError(() => of(SECTORES_POR_DEFECTO)),
    ),
    { initialValue: SECTORES_POR_DEFECTO },
  );

  protected readonly desde = computed(() => (this.parametros().pagina - 1) * TAMANO_PAGINA + 1);
  protected readonly hasta = computed(() =>
    Math.min(this.desde() + TAMANO_PAGINA - 1, this.vista().total),
  );
  protected readonly hayMas = computed(
    () => this.vista().modo === 'lista' && this.hasta() < this.vista().total,
  );

  private readonly escritura = new Subject<string>();

  constructor() {
    this.escritura
      .pipe(debounceTime(350), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((texto) => this.navegar({ q: texto.trim() || null, pagina: null }));
  }

  private cargar(p: Parametros): Observable<Vista> {
    const modo = p.q.length >= 2 ? 'busqueda' : 'lista';
    const origen: Observable<Pick<Vista, 'filas' | 'total'>> =
      modo === 'busqueda'
        ? this.api.buscar(p.q, 50).pipe(
            map((items) => {
              let filas: Fila[] = items;
              if (p.sector) filas = filas.filter((f) => f.sector === p.sector);
              if (p.rating) filas = filas.filter((f) => f.rating === p.rating);
              const signo = p.orden === 'peor' ? 1 : -1;
              filas = [...filas].sort((a, b) => signo * ((a.score ?? -1) - (b.score ?? -1)));
              return { filas, total: filas.length };
            }),
          )
        : this.api
            .calificaciones({
              sector: p.sector,
              rating: p.rating,
              orden: p.orden,
              limite: TAMANO_PAGINA,
              desplazamiento: (p.pagina - 1) * TAMANO_PAGINA,
            })
            .pipe(map((pag) => ({ filas: pag.items, total: pag.total })));

    return origen.pipe(
      map((v): Vista => ({ estado: 'ok', modo, ...v })),
      catchError(() => of<Vista>({ estado: 'error', filas: [], total: 0, modo })),
      startWith<Vista>({ estado: 'cargando', filas: [], total: 0, modo }),
    );
  }

  protected escribir(texto: string): void {
    this.escritura.next(texto);
  }

  protected cambiar(clave: 'sector' | 'rating' | 'orden', valor: string): void {
    this.navegar({ [clave]: valor || null, pagina: null });
  }

  protected irA(pagina: number): void {
    this.navegar({ pagina: pagina > 1 ? pagina : null });
  }

  protected limpiar(): void {
    this.navegar({ q: null, sector: null, rating: null, orden: null, pagina: null });
  }

  protected reintentar(): void {
    this.reintento.update((n) => n + 1);
  }

  private navegar(queryParams: Record<string, string | number | null>): void {
    void this.router.navigate([], {
      relativeTo: this.ruta,
      queryParams,
      queryParamsHandling: 'merge',
    });
  }
}
