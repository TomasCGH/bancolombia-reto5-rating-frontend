import { Component, input } from '@angular/core';

/**
 * Franjas de colores: trazos redondeados que recuerdan una brisa de colores. Es un dibujo propio
 * (SVG), decorativo: no lleva información, por eso está oculto para lectores de pantalla.
 */
@Component({
  selector: 'app-franjas',
  template: `
    <svg viewBox="0 0 440 300" aria-hidden="true" focusable="false" [class.pequena]="pequena()">
      <path class="f f1" d="M24 262 C 46 150 160 64 336 52" stroke="#a04dd0" />
      <path class="f f2" d="M10 214 C 44 124 150 50 270 40" stroke="#ffdf00" />
      <path class="f f3" d="M64 282 C 112 186 214 116 392 104" stroke="#ff7422" />
      <path class="f f4" d="M176 286 C 232 224 304 188 424 180" stroke="#00cdec" />
      <path class="f f5" d="M118 292 C 176 244 268 224 410 222" stroke="#00cc8d" />
    </svg>
  `,
  styles: `
    :host {
      display: block;
    }
    svg {
      width: 100%;
      height: auto;
      display: block;
    }
    .f {
      fill: none;
      stroke-linecap: round;
      stroke-dasharray: 520;
      stroke-dashoffset: 520;
      animation: trazo 1.1s cubic-bezier(0.2, 0.8, 0.2, 1) forwards;
    }
    .f1 {
      stroke-width: 15;
      animation-delay: 0.05s;
    }
    .f2 {
      stroke-width: 13;
      animation-delay: 0.15s;
    }
    .f3 {
      stroke-width: 24;
      animation-delay: 0.25s;
    }
    .f4 {
      stroke-width: 14;
      animation-delay: 0.35s;
    }
    .f5 {
      stroke-width: 19;
      animation-delay: 0.45s;
    }
    .pequena .f {
      stroke-width: 11;
    }
    @keyframes trazo {
      to {
        stroke-dashoffset: 0;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .f {
        stroke-dashoffset: 0;
        animation: none;
      }
    }
  `,
})
export class Franjas {
  readonly pequena = input(false);
}
