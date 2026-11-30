import { Component, inject } from '@angular/core';
import { CargaService } from '../core/carga';

/**
 * Barra fina de colores en el borde superior mientras hay algo cargando. Aparece con un retraso de
 * 150 ms para que las cargas rápidas no la hagan parpadear.
 */
@Component({
  selector: 'app-barra-carga',
  template: `
    @if (carga.activa()) {
      <div class="barra" role="progressbar" aria-label="Cargando" aria-busy="true"></div>
    }
  `,
  styles: `
    .barra {
      position: fixed;
      inset: 0 0 auto 0;
      height: 5px;
      z-index: 100;
      opacity: 0;
      background: linear-gradient(90deg, #a04dd0, #ffdf00, #ff7422, #00cdec, #00cc8d, #a04dd0);
      background-size: 200% 100%;
      animation:
        aparece 0.01s 0.15s forwards,
        desliza 1.1s linear infinite;
    }
    @keyframes aparece {
      to {
        opacity: 1;
      }
    }
    @keyframes desliza {
      to {
        background-position: -200% 0;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .barra {
        opacity: 1;
      }
    }
  `,
})
export class BarraCarga {
  protected readonly carga = inject(CargaService);
}
