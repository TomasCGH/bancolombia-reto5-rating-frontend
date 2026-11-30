import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { RatingBadge } from './rating-badge';

function crear(rating: 'AAA' | 'D' | null) {
  const f = TestBed.createComponent(RatingBadge);
  f.componentRef.setInput('rating', rating);
  f.detectChanges();
  return f.nativeElement as HTMLElement;
}

describe('RatingBadge', () => {
  it('muestra la letra y la lee con su nivel de riesgo (el color no va solo)', () => {
    const el = crear('D');
    expect(el.textContent).toContain('D');
    expect(el.querySelector('.badge')?.getAttribute('aria-label')).toBe('Rating D, Riesgo crítico');
  });

  it('sin rating muestra «Sin rating»', () => {
    expect(crear(null).textContent).toContain('Sin rating');
  });
});
