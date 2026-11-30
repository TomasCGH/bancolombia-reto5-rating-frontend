import { Component, inject, input, output, signal } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { catchError, debounceTime, distinctUntilChanged, of, switchMap } from 'rxjs';
import { ApiService } from '../core/api.service';
import { EmpresaBusqueda } from '../core/models';
import { RatingBadge } from './rating-badge';

/** Cuadro de búsqueda por nombre o NIT: muestra coincidencias y avisa cuál se elige. */
@Component({
  selector: 'app-buscador-empresa',
  imports: [RatingBadge],
  template: `
    <label [for]="id()" class="etiqueta">{{ etiqueta() }}</label>
    <input
      [id]="id()"
      class="campo"
      type="search"
      autocomplete="off"
      placeholder="Nombre o NIT (mínimo 2 letras)"
      [value]="texto()"
      (input)="texto.set($any($event.target).value)"
    />
    <p class="estado" aria-live="polite">
      @if (cargando()) {
        Buscando…
      } @else if (texto().trim().length >= 2 && resultados().length === 0) {
        No hay coincidencias.
      } @else if (resultados().length) {
        {{ resultados().length }} coincidencias.
      }
    </p>
    @if (resultados().length) {
      <ul class="lista">
        @for (e of resultados(); track e.nit) {
          <li>
            <button type="button" (click)="elegir(e)">
              <span class="lista__nombre"
                >{{ e.razon_social }}<small>{{ e.nit }} · {{ e.sector }}</small></span
              >
              <app-rating-badge [rating]="e.rating" />
            </button>
          </li>
        }
      </ul>
    }
  `,
  styles: `
    :host {
      display: grid;
      gap: 0.4rem;
    }
    .etiqueta {
      font-weight: 700;
    }
    .estado {
      min-height: 1.2rem;
      font-size: 0.82rem;
      color: var(--muted);
    }
    .lista {
      list-style: none;
      margin: 0;
      padding: 0;
      border: 1px solid var(--line);
      border-radius: var(--radius-sm);
      overflow: hidden;
      background: #fff;
    }
    li + li {
      border-top: 1px solid var(--line);
    }
    button {
      width: 100%;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 1rem;
      padding: 0.7rem 0.9rem;
      border: 0;
      background: #fff;
      font: inherit;
      text-align: left;
      cursor: pointer;
      &:hover {
        background: var(--paper-2);
      }
    }
    .lista__nombre {
      display: grid;
      font-weight: 650;
      small {
        color: var(--muted);
        font-weight: 450;
        font-size: 0.78rem;
      }
    }
  `,
})
export class BuscadorEmpresa {
  private readonly api = inject(ApiService);

  readonly id = input.required<string>();
  readonly etiqueta = input('Empresa');
  readonly elegida = output<EmpresaBusqueda>();

  protected readonly texto = signal('');
  protected readonly resultados = signal<EmpresaBusqueda[]>([]);
  protected readonly cargando = signal(false);

  constructor() {
    toObservable(this.texto)
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        switchMap((t) => {
          const q = t.trim();
          if (q.length < 2) {
            this.cargando.set(false);
            return of<EmpresaBusqueda[]>([]);
          }
          this.cargando.set(true);
          return this.api.buscar(q, 6).pipe(catchError(() => of<EmpresaBusqueda[]>([])));
        }),
      )
      .subscribe((r) => {
        this.resultados.set(r);
        this.cargando.set(false);
      });
  }

  protected elegir(e: EmpresaBusqueda): void {
    this.elegida.emit(e);
    this.texto.set('');
    this.resultados.set([]);
  }
}
