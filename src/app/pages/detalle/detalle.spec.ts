import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { ChartComponent } from '../../shared/chart';
import { Simulador } from '../../shared/simulador';
import { HISTORIAL } from '../../testing/fixtures';
import { ChartFalso } from '../pruebas-comunes';
import { Detalle } from './detalle';

async function montar(nit = '900000010-0', vista?: string) {
  TestBed.configureTestingModule({
    providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
  }).overrideComponent(Detalle, {
    remove: { imports: [ChartComponent, Simulador] },
    add: { imports: [ChartFalso, SimuladorFalso] },
  });
  const http = TestBed.inject(HttpTestingController);
  const f = TestBed.createComponent(Detalle);
  f.componentRef.setInput('nit', nit);
  if (vista) f.componentRef.setInput('vista', vista);
  f.detectChanges();
  await f.whenStable();
  return { f, http, el: f.nativeElement as HTMLElement };
}

import { Component, input } from '@angular/core';

@Component({ selector: 'app-simulador', template: '<p class="sim-falso">simulador</p>' })
class SimuladorFalso {
  readonly codigo = input<string>();
  readonly version = input<number>();
  readonly razones = input<unknown>();
  readonly scoreReal = input<number>();
  readonly ratingReal = input<string>();
}

async function conDatos(vista?: string) {
  const m = await montar('900000010-0', vista);
  m.http.expectOne((r) => r.url.endsWith('/api/rating')).flush(HISTORIAL);
  m.f.detectChanges();
  return m;
}

describe('Detalle de empresa', () => {
  it('pide el historial del NIT de la ruta y muestra el rating vigente en el resumen', async () => {
    const { f, http, el } = await montar();
    const req = http.expectOne((r) => r.url.endsWith('/api/rating'));
    expect(req.request.params.get('nit')).toBe('900000010-0');
    req.flush(HISTORIAL);
    f.detectChanges();

    expect(el.querySelector('h1')?.textContent).toContain('Andina Comercial 10');
    expect(el.querySelector('.resumen')?.textContent).toContain('PYME v1');
    expect(el.querySelector('.resumen')?.textContent).toContain('tomas.gomez');
    expect(el.querySelector('nav.migas, app-migas')?.textContent).toContain('Empresas');
  });

  it('por defecto abre «Por qué este rating» con los puntos por regla ya explicados', async () => {
    const { el } = await conDatos();
    const pestanas = [...el.querySelectorAll('[role="tab"]')];
    expect(pestanas.map((t) => t.textContent?.trim())).toEqual([
      'Por qué este rating',
      'Simulador',
      'Trazabilidad',
      'Historial',
    ]);
    expect(pestanas[0].getAttribute('aria-selected')).toBe('true');
    expect(el.querySelectorAll('.reglas li')).toHaveLength(2);
    expect(el.textContent).toContain('Liquidez');
    expect(el.textContent).toContain('1,90×'); // la liquidez se muestra en "veces"
    expect(el.textContent).toContain('36,5'); // el endeudamiento, como porcentaje
    expect(el.querySelector('.traza')).toBeNull(); // las otras pestañas no se pintan hasta elegirlas
  });

  it('la pestaña Trazabilidad muestra la huella abreviada', async () => {
    const { el } = await conDatos('trazabilidad');
    expect(el.querySelector('[role="tab"][aria-selected="true"]')?.textContent).toContain(
      'Trazabilidad',
    );
    expect(el.querySelector('.traza code')?.textContent).toContain('…');
    expect(el.textContent).toContain('nunca se editan');
  });

  it('la pestaña Historial lista todas las ejecuciones, la primera como vigente', async () => {
    const { el } = await conDatos('historial');
    expect(el.querySelectorAll('.tabla-wrap tbody tr')).toHaveLength(2);
    expect(el.textContent).toContain('Vigente');
  });

  it('la pestaña Simulador usa el componente del simulador', async () => {
    const { el } = await conDatos('simulador');
    expect(el.querySelector('app-simulador')).toBeTruthy();
  });

  it('una vista desconocida cae en la primera pestaña', async () => {
    const { el } = await conDatos('inventada');
    expect(el.querySelector('[role="tab"][aria-selected="true"]')?.textContent).toContain(
      'Por qué este rating',
    );
  });

  it('ofrece comparar con otra empresa llevando el NIT actual', async () => {
    const { el } = await conDatos();
    const enlace = [...el.querySelectorAll('a')].find((a) =>
      a.textContent?.includes('Comparar con otra empresa'),
    );
    expect(enlace?.getAttribute('href')).toContain('a=900000010-0');
  });

  it('NIT inexistente (404) → mensaje claro, no error genérico', async () => {
    const { f, http, el } = await montar('000');
    http
      .expectOne((r) => r.url.endsWith('/api/rating'))
      .flush({ error: 'no existe' }, { status: 404, statusText: 'Not Found' });
    f.detectChanges();
    expect(el.textContent).toContain('No encontramos esa empresa');
    expect(el.querySelector('app-estado-error')).toBeNull();
  });

  it('error de red → estado de error con reintento', async () => {
    const { f, http, el } = await montar();
    http
      .expectOne((r) => r.url.endsWith('/api/rating'))
      .flush('x', { status: 500, statusText: 'Error' });
    f.detectChanges();
    expect(el.querySelector('app-estado-error')).toBeTruthy();
  });

  it('empresa sin calificaciones → lo dice y explica cómo generarlas', async () => {
    const { f, http, el } = await montar();
    http.expectOne((r) => r.url.endsWith('/api/rating')).flush({ ...HISTORIAL, historial: [] });
    f.detectChanges();
    expect(el.textContent).toContain('aún no tiene calificaciones');
  });
});
