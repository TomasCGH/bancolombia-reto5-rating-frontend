import { Component, computed, input } from '@angular/core';
import { Rating } from '../core/models';
import { INFO_RATING } from '../core/rating';
import { formatoScore } from '../core/formato';

/** Medidor semicircular de 0 a 100. El arco se anima con una transición CSS. */
@Component({
  selector: 'app-gauge',
  template: `
    <svg viewBox="0 0 200 118" role="img" [attr.aria-label]="'Score ' + texto() + ' de 100'">
      <path d="M 20 100 A 80 80 0 0 1 180 100" pathLength="100" class="pista" />
      <path
        d="M 20 100 A 80 80 0 0 1 180 100"
        pathLength="100"
        class="valor"
        [attr.stroke]="color()"
        [attr.stroke-dasharray]="relleno() + ' 100'"
      />
      <text x="100" y="92" text-anchor="middle" class="numero">{{ texto() }}</text>
      <text x="100" y="112" text-anchor="middle" class="de">de 100</text>
    </svg>
  `,
  styles: `
    svg {
      width: 100%;
      max-width: 280px;
      display: block;
      margin-inline: auto;
    }
    path {
      fill: none;
      stroke-width: 14;
      stroke-linecap: round;
    }
    .pista {
      stroke: #efefea;
    }
    .valor {
      transition: stroke-dasharray 900ms cubic-bezier(0.2, 0.8, 0.2, 1);
    }
    .numero {
      font-size: 34px;
      font-weight: 800;
      fill: #0f0f0f;
      letter-spacing: -0.02em;
    }
    .de {
      font-size: 11px;
      fill: #5b5b57;
    }
    @media (prefers-reduced-motion: reduce) {
      .valor {
        transition: none;
      }
    }
  `,
})
export class Gauge {
  readonly score = input.required<number>();
  readonly rating = input.required<Rating>();
  protected readonly texto = computed(() => formatoScore(this.score()));
  protected readonly color = computed(() => INFO_RATING[this.rating()].color);
  protected readonly relleno = computed(() => Math.max(0, Math.min(100, this.score())));
}
