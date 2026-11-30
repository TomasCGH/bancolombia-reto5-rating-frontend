import { Component, computed, input } from '@angular/core';
import { Rating } from '../core/models';
import { INFO_RATING, etiquetaGrupo } from '../core/rating';

/** Insignia de rating: letra + color + nivel de riesgo (el color nunca va solo). */
@Component({
  selector: 'app-rating-badge',
  template: `
    @if (rating(); as r) {
      <span
        class="badge"
        [class.badge--grande]="grande()"
        [style.--c]="info()!.color"
        [style.--t]="info()!.tinte"
        [attr.aria-label]="'Rating ' + r + ', ' + grupo()"
      >
        <span class="badge__punto" aria-hidden="true"></span>{{ r }}
      </span>
    } @else {
      <span class="badge badge--vacio">Sin rating</span>
    }
  `,
  styles: `
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      padding: 0.2rem 0.7rem;
      border-radius: 999px;
      font-weight: 700;
      font-size: 0.85rem;
      background: var(--t);
      color: #0f0f0f;
      border: 1.5px solid var(--c);
      white-space: nowrap;
    }
    .badge__punto {
      width: 0.6rem;
      height: 0.6rem;
      border-radius: 50%;
      background: var(--c);
    }
    .badge--grande {
      font-size: 1.6rem;
      padding: 0.35rem 1.1rem;
      gap: 0.65rem;
    }
    .badge--grande .badge__punto {
      width: 0.9rem;
      height: 0.9rem;
    }
    .badge--vacio {
      background: #f6f6f3;
      border-color: #e3e3df;
      color: #5b5b57;
      font-weight: 500;
    }
  `,
})
export class RatingBadge {
  readonly rating = input<Rating | null | undefined>(null);
  readonly grande = input(false);
  protected readonly info = computed(() => (this.rating() ? INFO_RATING[this.rating()!] : null));
  protected readonly grupo = computed(() => (this.rating() ? etiquetaGrupo(this.rating()!) : ''));
}
