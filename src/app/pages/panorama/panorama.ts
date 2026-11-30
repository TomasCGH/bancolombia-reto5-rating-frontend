import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { formatoEntero, formatoFecha, formatoPorcentaje, formatoScore } from '../../core/formato';
import {
  descripcionDistribucion,
  graficoDistribucion,
  graficoGrupos,
  graficoSectores,
} from '../../core/graficos';
import { ItemCalificacion, Resumen } from '../../core/models';
import { scoreARating } from '../../core/rating';
import { ChartComponent } from '../../shared/chart';
import { EstadoError } from '../../shared/estado-error';
import { Flecha } from '../../shared/flecha';
import { Franjas } from '../../shared/franjas';
import { Gauge } from '../../shared/gauge';
import { RatingBadge } from '../../shared/rating-badge';

type Estado = 'cargando' | 'ok' | 'error';

@Component({
  selector: 'app-panorama',
  imports: [RouterLink, ChartComponent, EstadoError, Flecha, Franjas, Gauge, RatingBadge],
  templateUrl: './panorama.html',
  styleUrl: './panorama.scss',
})
export class Panorama {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly estado = signal<Estado>('cargando');
  protected readonly resumen = signal<Resumen | null>(null);
  protected readonly mejores = signal<ItemCalificacion[]>([]);
  protected readonly atencion = signal<ItemCalificacion[]>([]);
  protected readonly texto = signal('');

  protected readonly distribucion = computed(() => graficoDistribucion(this.resumen()!));
  protected readonly grupos = computed(() => graficoGrupos(this.resumen()!));
  protected readonly sectores = computed(() => graficoSectores(this.resumen()!));
  protected readonly descripcion = computed(() => descripcionDistribucion(this.resumen()!));

  protected readonly ratingPromedio = computed(() =>
    scoreARating(this.resumen()?.score_promedio ?? 0),
  );
  protected readonly kpis = computed(() => {
    const r = this.resumen();
    if (!r) return [];
    const bajo = r.distribucion_rating
      .filter((d) => ['AAA', 'AA', 'A'].includes(d.rating))
      .reduce((s, d) => s + d.empresas, 0);
    return [
      {
        etiqueta: 'Empresas calificadas',
        valor: formatoEntero(r.calificadas),
        nota: `de ${formatoEntero(r.total_empresas)} en la base`,
      },
      {
        etiqueta: 'Score promedio',
        valor: formatoScore(r.score_promedio ?? 0),
        nota: 'escala de 0 a 100',
      },
      {
        etiqueta: 'En riesgo bajo',
        valor: formatoPorcentaje(r.calificadas ? bajo / r.calificadas : 0),
        nota: 'ratings AAA, AA y A',
      },
      {
        etiqueta: 'Última ejecución',
        valor: r.ultima_ejecucion ? formatoFecha(r.ultima_ejecucion) : '—',
        nota: 'hora de Bogotá',
      },
    ];
  });
  protected readonly maxMetodologia = computed(() =>
    Math.max(1, ...(this.resumen()?.por_metodologia.map((m) => m.empresas) ?? [1])),
  );

  constructor() {
    this.cargar();
  }

  protected cargar(): void {
    this.estado.set('cargando');
    forkJoin({
      resumen: this.api.resumen(),
      mejores: this.api.calificaciones({ limite: 5, orden: 'mejor' }),
      atencion: this.api.calificaciones({ limite: 5, orden: 'peor' }),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (d) => {
          this.resumen.set(d.resumen);
          this.mejores.set(d.mejores.items);
          this.atencion.set(d.atencion.items);
          this.estado.set('ok');
        },
        error: () => this.estado.set('error'),
      });
  }

  protected buscar(evento: Event): void {
    evento.preventDefault();
    const q = this.texto().trim();
    void this.router.navigate(['/empresas'], { queryParams: q ? { q } : {} });
  }
}
