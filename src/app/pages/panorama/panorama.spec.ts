import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { ChartComponent } from '../../shared/chart';
import { RESUMEN } from '../../testing/fixtures';
import { ChartFalso } from '../pruebas-comunes';
import { Panorama } from './panorama';

function montar() {
  TestBed.configureTestingModule({
    providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
  }).overrideComponent(Panorama, {
    remove: { imports: [ChartComponent] },
    add: { imports: [ChartFalso] },
  });
  const http = TestBed.inject(HttpTestingController);
  const f = TestBed.createComponent(Panorama);
  f.detectChanges();
  return { f, http, el: f.nativeElement as HTMLElement };
}

describe('Panorama', () => {
  it('muestra esqueletos mientras carga', () => {
    const { el, http } = montar();
    expect(el.querySelector('[aria-busy="true"]')).toBeTruthy();
    http.match(() => true); // las peticiones quedan pendientes
  });

  it('con datos muestra los KPI, las listas y las metodologías', () => {
    const { f, http, el } = montar();
    http.expectOne((r) => r.url.endsWith('/api/resumen')).flush(RESUMEN);
    const listas = http.match((r) => r.url.endsWith('/api/calificaciones'));
    expect(listas).toHaveLength(2);
    const item = (nit: string, rating: string, score: number) => ({
      nit,
      razon_social: `Empresa ${nit}`,
      sector: 'AGRO',
      tamano: 'PYME',
      ciudad: 'Cali',
      score,
      rating,
      ejecutado_en: '',
    });
    const mejores = listas.find((r) => r.request.params.get('orden') === 'mejor')!;
    const atencion = listas.find((r) => r.request.params.get('orden') === 'peor')!;
    mejores.flush({ total: 10, items: [item('1', 'AAA', 99)] });
    atencion.flush({ total: 10, items: [item('2', 'D', 5)] });
    f.detectChanges();

    expect(el.querySelectorAll('.kpi')).toHaveLength(4);
    expect(el.textContent).toContain('72,5'); // score promedio
    expect(el.textContent).toContain('60,0'); // 6 de 10 en AAA/AA/A
    expect(el.textContent).toContain('CORPORATIVA');
    expect(el.textContent).toContain('Empresa 1');
    expect(el.textContent).toContain('Empresa 2');
  });

  it('si el backend falla, muestra el error y permite reintentar', () => {
    const { f, http, el } = montar();
    // forkJoin cancela las demás peticiones en cuanto una falla
    http
      .expectOne((r) => r.url.endsWith('/api/resumen'))
      .flush('x', { status: 500, statusText: 'Error' });
    f.detectChanges();
    expect(el.querySelector('app-estado-error')).toBeTruthy();

    (el.querySelector('app-estado-error button') as HTMLButtonElement).click();
    f.detectChanges();
    expect(http.match((r) => r.url.endsWith('/api/resumen'))).toHaveLength(1); // volvió a pedir
  });
});
