import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { RESUMEN } from '../../testing/fixtures';
import { Empresas } from './empresas';

const fila = (n: number, rating: string, score: number, sector = 'AGRO') => ({
  nit: `9000000${n}-0`,
  razon_social: `Empresa ${n}`,
  sector,
  tamano: 'PYME',
  ciudad: 'Cali',
  score,
  rating,
  ejecutado_en: '',
});

async function montar(entradas: Record<string, string> = {}) {
  TestBed.configureTestingModule({
    providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
  });
  const http = TestBed.inject(HttpTestingController);
  const f = TestBed.createComponent(Empresas);
  for (const [k, v] of Object.entries(entradas)) f.componentRef.setInput(k, v);
  f.detectChanges();
  await f.whenStable();
  http.expectOne((r) => r.url.endsWith('/api/resumen')).flush(RESUMEN); // para el selector de sectores
  return { f, http, el: f.nativeElement as HTMLElement };
}

describe('Empresas', () => {
  it('sin búsqueda: lista paginada con 20 por página, mejor score primero', async () => {
    const { f, http, el } = await montar();
    const req = http.expectOne((r) => r.url.endsWith('/api/calificaciones'));
    expect(req.request.params.get('limite')).toBe('20');
    expect(req.request.params.get('desplazamiento')).toBe('0');
    expect(req.request.params.get('orden')).toBe('mejor');
    req.flush({ total: 45, items: [fila(1, 'AAA', 99), fila(2, 'B', 41)] });
    f.detectChanges();

    expect(el.querySelectorAll('tbody tr')).toHaveLength(2);
    expect(el.querySelector('.conteo')?.textContent).toContain('de 45 empresas');
    expect(el.textContent).toContain('Siguiente'); // hay más páginas
  });

  it('los filtros de la URL viajan al backend (sector, rating, orden, página)', async () => {
    const { http } = await montar({ sector: 'agro', rating: 'ccc', orden: 'peor', pagina: '3' });
    const req = http.expectOne((r) => r.url.endsWith('/api/calificaciones'));
    expect(req.request.params.get('sector')).toBe('AGRO');
    expect(req.request.params.get('rating')).toBe('CCC');
    expect(req.request.params.get('orden')).toBe('peor');
    expect(req.request.params.get('desplazamiento')).toBe('40');
    req.flush({ total: 100, items: [] });
  });

  it('con 2+ letras busca por nombre/NIT y ordena y filtra en el cliente', async () => {
    const { f, http, el } = await montar({ q: 'Andina', rating: 'AAA' });
    const req = http.expectOne((r) => r.url.endsWith('/api/empresas'));
    expect(req.request.params.get('q')).toBe('Andina');
    req.flush([fila(1, 'AA', 85), fila(2, 'AAA', 95), fila(3, 'AAA', 91), fila(4, 'D', 4)]);
    f.detectChanges();

    const nombres = [...el.querySelectorAll('tbody tr .enlace-fila')].map((a) =>
      a.textContent?.trim(),
    );
    expect(nombres).toEqual(['Empresa 2', 'Empresa 3']); // solo AAA, de mayor a menor score
    expect(el.querySelector('.conteo')?.textContent).toContain('2 resultados para «Andina»');
  });

  it('sin resultados ofrece limpiar los filtros', async () => {
    const { f, http, el } = await montar({ q: 'zzzz' });
    http.expectOne((r) => r.url.endsWith('/api/empresas')).flush([]);
    f.detectChanges();
    expect(el.textContent).toContain('No encontramos empresas con esos criterios');
  });

  it('error del backend → estado de error', async () => {
    const { f, http, el } = await montar();
    http
      .expectOne((r) => r.url.endsWith('/api/calificaciones'))
      .flush('x', { status: 500, statusText: 'Error' });
    f.detectChanges();
    expect(el.querySelector('app-estado-error')).toBeTruthy();
  });

  it('«Exportar CSV» apunta al backend con los mismos filtros del listado', async () => {
    const { f, http, el } = await montar({ sector: 'agro', rating: 'ccc', orden: 'peor' });
    http
      .expectOne((r) => r.url.endsWith('/api/calificaciones'))
      .flush({ total: 3, items: [fila(1, 'CCC', 40)] });
    f.detectChanges();
    const enlace = [...el.querySelectorAll('a')].find((a) =>
      a.textContent?.includes('Exportar CSV'),
    )!;
    expect(enlace.getAttribute('href')).toMatch(
      /\/api\/exportar\.csv\?sector=AGRO&rating=CCC&orden=peor$/,
    );
    expect(enlace.hasAttribute('download')).toBe(true);
    expect(el.querySelector('.nota-csv')).toBeNull(); // la nota solo aparece al buscar por texto
  });

  it('al buscar por texto avisa que el CSV no aplica la búsqueda', async () => {
    const { f, http, el } = await montar({ q: 'Andina' });
    http.expectOne((r) => r.url.endsWith('/api/empresas')).flush([fila(1, 'AA', 85)]);
    f.detectChanges();
    expect(el.querySelector('.nota-csv')?.textContent).toContain('no aplica la búsqueda');
  });
});
