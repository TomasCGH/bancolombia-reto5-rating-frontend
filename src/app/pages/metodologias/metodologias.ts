import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { formatoEntero } from '../../core/formato';
import { MetodologiaInfo, ReglaMetodologia } from '../../core/models';
import { formatearRazon, infoRegla, LIMITES_RATING, ORDEN_RATING } from '../../core/rating';
import { EstadoError } from '../../shared/estado-error';
import { Flecha } from '../../shared/flecha';
import { Franjas } from '../../shared/franjas';
import { Migas } from '../../shared/migas';
import { RatingBadge } from '../../shared/rating-badge';

type Estado = 'cargando' | 'ok' | 'error';

interface Grupo {
  codigo: string;
  nombre: string;
  versiones: MetodologiaInfo[];
  vigente: number;
}

/** Colores de acento para distinguir los pesos de cada regla (el nombre siempre está escrito al lado). */
const ACENTOS = ['#a04dd0', '#ffdf00', '#ff7422', '#00cdec', '#00cc8d'];

@Component({
  selector: 'app-metodologias',
  imports: [RouterLink, EstadoError, Flecha, Franjas, Migas, RatingBadge],
  templateUrl: './metodologias.html',
  styleUrl: './metodologias.scss',
})
export class Metodologias {
  private readonly api = inject(ApiService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly migas = [{ texto: 'Inicio', ruta: '/' }, { texto: 'Metodologías' }];
  protected readonly estado = signal<Estado>('cargando');
  protected readonly lista = signal<MetodologiaInfo[]>([]);
  /** Versión elegida por metodología (por defecto, la vigente). */
  protected readonly elegida = signal<Record<string, number>>({});

  protected readonly escala = LIMITES_RATING.map(([minimo, rating], i, todo) => ({
    rating,
    minimo,
    maximo: i === 0 ? 100 : todo[i - 1][0] - 0.01,
  }));
  protected readonly ratings = ORDEN_RATING;
  protected readonly info = infoRegla;
  protected readonly formato = formatearRazon;
  protected readonly entero = formatoEntero;

  protected readonly grupos = computed<Grupo[]>(() => {
    const porCodigo = new Map<string, MetodologiaInfo[]>();
    for (const m of this.lista()) porCodigo.set(m.codigo, [...(porCodigo.get(m.codigo) ?? []), m]);
    return [...porCodigo.entries()].map(([codigo, versiones]) => {
      versiones.sort((a, b) => a.version - b.version);
      return {
        codigo,
        nombre: versiones[0].nombre,
        versiones,
        vigente: versiones[versiones.length - 1].version,
      };
    });
  });
  protected readonly totalEmpresas = computed(() =>
    this.lista().reduce((s, m) => s + m.empresas, 0),
  );

  constructor() {
    this.cargar();
  }

  protected cargar(): void {
    this.estado.set('cargando');
    this.api
      .metodologias()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (l) => {
          this.lista.set(l);
          this.estado.set('ok');
        },
        error: () => this.estado.set('error'),
      });
  }

  protected versionActual(g: Grupo): MetodologiaInfo {
    const v = this.elegida()[g.codigo] ?? g.vigente;
    return g.versiones.find((x) => x.version === v) ?? g.versiones[g.versiones.length - 1];
  }

  protected elegir(codigo: string, version: number): void {
    this.elegida.update((e) => ({ ...e, [codigo]: version }));
  }

  protected acento(i: number): string {
    return ACENTOS[i % ACENTOS.length];
  }

  /** Qué cambió una regla respecto a la versión anterior (vacío si no hay versión anterior o no cambió). */
  protected cambios(g: Grupo, m: MetodologiaInfo, r: ReglaMetodologia): string[] {
    const anterior = g.versiones.find((x) => x.version === m.version - 1);
    if (!anterior) return [];
    const antes = anterior.reglas.find((x) => x.nombre === r.nombre);
    if (!antes) return ['Regla nueva'];
    const c: string[] = [];
    if (antes.maximo !== r.maximo) c.push(`peso ${antes.maximo} → ${r.maximo}`);
    if (antes.malo !== r.malo)
      c.push(
        `0 puntos: ${formatearRazon(r.nombre, antes.malo)} → ${formatearRazon(r.nombre, r.malo)}`,
      );
    if (antes.bueno !== r.bueno)
      c.push(
        `completos: ${formatearRazon(r.nombre, antes.bueno)} → ${formatearRazon(r.nombre, r.bueno)}`,
      );
    return c;
  }
}
