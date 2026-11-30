import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

export interface Miga {
  texto: string;
  ruta?: string;
}

/** Migas de pan: dónde estás y cómo volver. La última no es un enlace (es la página actual). */
@Component({
  selector: 'app-migas',
  imports: [RouterLink],
  template: `
    <nav class="migas" aria-label="Ruta de navegación">
      <ol>
        @for (m of items(); track m.texto; let ultima = $last) {
          <li>
            @if (m.ruta && !ultima) {
              <a [routerLink]="m.ruta">{{ m.texto }}</a>
            } @else {
              <span [attr.aria-current]="ultima ? 'page' : null">{{ m.texto }}</span>
            }
          </li>
        }
      </ol>
    </nav>
  `,
  styles: `
    ol {
      list-style: none;
      display: flex;
      flex-wrap: wrap;
      gap: 0.4rem;
      margin: 0;
      padding: 0;
      font-size: 0.85rem;
      color: var(--muted);
    }
    li + li::before {
      content: '→';
      margin-right: 0.4rem;
      color: var(--muted);
    }
    a {
      color: var(--muted);
      text-decoration: none;
      &:hover {
        color: var(--ink);
        text-decoration: underline;
        text-underline-offset: 3px;
      }
    }
    [aria-current] {
      color: var(--ink);
    }
  `,
})
export class Migas {
  readonly items = input.required<Miga[]>();
}
