import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { METODOLOGIAS } from '../../testing/fixtures';
import { Metodologias } from './metodologias';

async function montar() {
  TestBed.configureTestingModule({
    providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
  });
  const http = TestBed.inject(HttpTestingController);
  const f = TestBed.createComponent(Metodologias);
  f.detectChanges();
  await f.whenStable();
  return { f, http, el: f.nativeElement as HTMLElement };
}

describe('Metodologías', () => {
  it('explica la selección, el cálculo y la escala aunque el backend no responda aún', async () => {
    const { el } = await montar();
    expect(el.textContent).toContain('Cómo se elige la metodología');
    expect(el.textContent).toContain('construcción');
    expect(el.querySelectorAll('table.escala tbody tr')).toHaveLength(8); // AAA … D
    expect(el.querySelector('[aria-busy="true"]')).toBeTruthy(); // mientras llega la lista
  });

  it('muestra una tarjeta por metodología, con su versión vigente (la más reciente)', async () => {
    const { f, http, el } = await montar();
    http.expectOne((r) => r.url.endsWith('/api/metodologias')).flush(METODOLOGIAS);
    f.detectChanges();

    const tarjetas = [...el.querySelectorAll('article.metodologia')];
    expect(tarjetas.map((t) => t.querySelector('h3')?.textContent?.trim())).toEqual([
      'CORPORATIVA',
      'PYME',
    ]);
    expect(tarjetas[0].textContent).toContain('6 empresas la usan');
    expect(tarjetas[0].querySelector('.version[aria-pressed="true"]')?.textContent).toContain(
      'Versión 2',
    );
    expect(tarjetas[1].querySelector('.versiones')).toBeNull(); // PYME solo tiene una versión
    expect(tarjetas[1].querySelectorAll('tbody tr')).toHaveLength(2);
  });

  it('al elegir la versión anterior muestra sus reglas, y la vigente marca qué cambió', async () => {
    const { f, http, el } = await montar();
    http.expectOne((r) => r.url.endsWith('/api/metodologias')).flush(METODOLOGIAS);
    f.detectChanges();

    const corporativa = el.querySelector('article.metodologia') as HTMLElement;
    // Versión 2 (vigente): resalta los cambios frente a la 1
    const cambios = [...corporativa.querySelectorAll('.cambio')].map((c) => c.textContent);
    expect(cambios).toContain('peso 20 → 15');
    expect(cambios.some((c) => c?.includes('0 puntos'))).toBe(true);

    const v1 = [...corporativa.querySelectorAll<HTMLButtonElement>('.version')].find((b) =>
      b.textContent?.includes('Versión 1'),
    )!;
    v1.click();
    f.detectChanges();
    expect(v1.getAttribute('aria-pressed')).toBe('true');
    expect(corporativa.querySelectorAll('.cambio')).toHaveLength(0); // la v1 no tiene anterior
    expect(corporativa.textContent).toContain('20 pts');
  });

  it('los pesos de cada metodología suman 100 en la barra', async () => {
    const { f, http, el } = await montar();
    http.expectOne((r) => r.url.endsWith('/api/metodologias')).flush(METODOLOGIAS);
    f.detectChanges();
    for (const barra of el.querySelectorAll('.pesos')) {
      const suma = [...barra.querySelectorAll('span')].reduce(
        (s, x) => s + Number(x.textContent),
        0,
      );
      expect(suma).toBe(100);
    }
  });

  it('error del backend → estado de error con reintento', async () => {
    const { f, http, el } = await montar();
    http
      .expectOne((r) => r.url.endsWith('/api/metodologias'))
      .flush('x', { status: 500, statusText: 'Error' });
    f.detectChanges();
    expect(el.querySelector('app-estado-error')).toBeTruthy();
  });
});
