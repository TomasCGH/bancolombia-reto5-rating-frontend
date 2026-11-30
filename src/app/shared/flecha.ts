import { Component } from '@angular/core';

/** Círculo amarillo con flecha: el indicador de «ir a» que se usa en botones y tarjetas. */
@Component({
  selector: 'app-flecha',
  template: `
    <span class="circulo" aria-hidden="true">
      <svg
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        stroke-width="1.6"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="M2.5 8h11M9 3.5 13.5 8 9 12.5" />
      </svg>
    </span>
  `,
  styles: `
    :host {
      display: inline-flex;
    }
    .circulo {
      width: 2.1rem;
      height: 2.1rem;
      border-radius: 50%;
      background: var(--amarillo);
      color: var(--ink);
      display: grid;
      place-items: center;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.18);
      transition: transform 0.15s;
    }
    svg {
      width: 1rem;
      height: 1rem;
    }
    :host-context(a:hover) .circulo,
    :host-context(button:hover) .circulo {
      transform: translateX(3px);
    }
  `,
})
export class Flecha {}
