import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { describe, expect, it, vi } from 'vitest';
import { HistorialEmpresa, Rating } from '../../core/models';
import { calificacion } from '../../testing/fixtures';
import { Comparar } from './comparar';

const historial = (
  nit: string,
  nombre: string,
  score: number,
  rating: Rating,
  metodologia = 'PYME',
): HistorialEmpresa => ({
  empresa: { nit, razon_social: nombre, sector: 'AGRO', tamano: 'PYME', ciudad: 'Cali' },
  historial: [calificacion({ score, rating, metodologia })],
});

async function montar(entradas: Record<string, string> = {}) {
  TestBed.configureTestingModule({
    providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
  });
  const http = TestBed.inject(HttpTestingController);
  const f = TestBed.createComponent(Comparar);
  for (const [k, v] of Object.entries(entradas)) f.componentRef.setInput(k, v);
  f.detectChanges();
  await f.whenStable();
  return { f, http, el: f.nativeElement as HTMLElement };
}

const pedidos = (http: HttpTestingController) => http.match((r) => r.url.endsWith('/api/rating'));
const nitDe = (r: { request: { params: { get(k: string): string | null } } }) =>
  r.request.params.get('nit');

async function conAmbas(a: HistorialEmpresa, b: HistorialEmpresa) {
  const m = await montar({ a: a.empresa.nit, b: b.empresa.nit });
  for (const r of pedidos(m.http)) r.flush(nitDe(r) === a.empresa.nit ? a : b);
  m.f.detectChanges();
  return m;
}

describe('Comparar empresas', () => {
  it('sin empresas elegidas muestra dos buscadores y no pide nada al backend', async () => {
    const { http, el } = await montar();
    expect(el.querySelectorAll('app-buscador-empresa')).toHaveLength(2);
    expect(el.textContent).toContain('Elige las dos empresas');
    http.expectNone(() => true);
  });

  it('con los dos NIT en la URL pide ambos historiales y muestra quién tiene más score', async () => {
    const { el } = await conAmbas(
      historial('1-1', 'Alfa S.A.S.', 90, 'AAA'),
      historial('2-2', 'Beta S.A.S.', 70, 'A'),
    );
    expect(el.querySelector('.veredicto')?.textContent).toContain('Alfa S.A.S.');
    expect(el.querySelector('.veredicto')?.textContent).toContain('20,0 puntos más alto');
    expect(el.querySelector('.veredicto')?.textContent).toContain('que el de Beta S.A.S.');
    expect(el.querySelectorAll('.elegida')).toHaveLength(2);
  });

  it('con scores casi iguales dice que son prácticamente el mismo', async () => {
    const { el } = await conAmbas(
      historial('1-1', 'Alfa', 80, 'AA'),
      historial('2-2', 'Beta', 80.02, 'AA'),
    );
    expect(el.querySelector('.veredicto')?.textContent).toContain('prácticamente el mismo score');
  });

  it('si las metodologías son distintas, avisa que los puntos por regla no son comparables', async () => {
    const { el } = await conAmbas(
      historial('1-1', 'Alfa', 90, 'AAA', 'PYME'),
      historial('2-2', 'Beta', 70, 'A', 'CORPORATIVA'),
    );
    expect(el.querySelector('.veredicto__nota')?.textContent).toContain('metodologías distintas');
  });

  it('señala la mejor razón de cada fila: más alta en liquidez, más baja en endeudamiento', async () => {
    const a = historial('1-1', 'Alfa', 90, 'AAA');
    const b = historial('2-2', 'Beta', 70, 'A');
    a.historial[0].detalle.razones = {
      ...a.historial[0].detalle.razones,
      liquidez: 2,
      endeudamiento: 0.3,
    };
    b.historial[0].detalle.razones = {
      ...b.historial[0].detalle.razones,
      liquidez: 1,
      endeudamiento: 0.6,
    };
    const { el } = await conAmbas(a, b);
    const filas = [...el.querySelectorAll('section[aria-labelledby="t-razones"] tbody tr')];
    const fila = (t: string) => filas.find((f) => f.querySelector('th')?.textContent?.includes(t))!;
    // el texto «(mejor)» (solo para lectores de pantalla) aparece en la columna de la empresa que gana
    expect(fila('Liquidez').querySelectorAll('td')[0].textContent).toContain('(mejor)');
    expect(fila('Endeudamiento').querySelectorAll('td')[0].textContent).toContain('(mejor)');
    expect(fila('Liquidez').querySelectorAll('td')[1].textContent).not.toContain('(mejor)');
  });

  it('un NIT inexistente (404) lo dice en ese lado y deja elegir otra', async () => {
    const { f, http, el } = await montar({ a: '1-1', b: '9-9' });
    for (const r of pedidos(http))
      nitDe(r) === '1-1'
        ? r.flush(historial('1-1', 'Alfa', 90, 'AAA'))
        : r.flush({ error: 'no' }, { status: 404, statusText: 'Not Found' });
    f.detectChanges();
    expect(el.textContent).toContain('No encontramos ese NIT');
    expect(el.textContent).not.toContain('puntos más alto'); // no hay veredicto sin las dos
  });

  it('avisa si se eligió la misma empresa dos veces', async () => {
    const { el } = await conAmbas(
      historial('1-1', 'Alfa', 90, 'AAA'),
      historial('1-1', 'Alfa', 90, 'AAA'),
    );
    expect(el.querySelector('.aviso')?.textContent).toContain('la misma empresa dos veces');
  });

  it('«Cambiar» e «Intercambiar» actualizan la URL (el enlace se puede compartir)', async () => {
    const { f, http, el } = await conAmbas(
      historial('1-1', 'Alfa', 90, 'AAA'),
      historial('2-2', 'Beta', 70, 'A'),
    );
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    [...el.querySelectorAll<HTMLButtonElement>('button')]
      .find((b) => b.textContent?.includes('Intercambiar'))!
      .click();
    expect(navegar).toHaveBeenLastCalledWith(
      [],
      expect.objectContaining({ queryParams: { a: '2-2', b: '1-1' } }),
    );

    el.querySelector<HTMLButtonElement>('.elegida button')!.click(); // «Cambiar» de A
    expect(navegar).toHaveBeenLastCalledWith(
      [],
      expect.objectContaining({ queryParams: { a: null } }),
    );
    http.verify();
    f.detectChanges();
  });
});
