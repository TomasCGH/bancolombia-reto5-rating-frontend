import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { ChartComponent } from '../../shared/chart';
import { HISTORIAL } from '../../testing/fixtures';
import { ChartFalso } from '../pruebas-comunes';
import { Detalle } from './detalle';

async function montar(nit = '900000010-0') {
  TestBed.configureTestingModule({
    providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
  }).overrideComponent(Detalle, {
    remove: { imports: [ChartComponent] },
    add: { imports: [ChartFalso] },
  });
  const http = TestBed.inject(HttpTestingController);
  const f = TestBed.createComponent(Detalle);
  f.componentRef.setInput('nit', nit);
  f.detectChanges();
  await f.whenStable();
  return { f, http, el: f.nativeElement as HTMLElement };
}

describe('Detalle de empresa', () => {
  it('pide el historial del NIT de la ruta y explica el rating vigente', async () => {
    const { f, http, el } = await montar();
    const req = http.expectOne((r) => r.url.endsWith('/api/rating'));
    expect(req.request.params.get('nit')).toBe('900000010-0');
    req.flush(HISTORIAL);
    f.detectChanges();

    expect(el.querySelector('h1')?.textContent).toContain('Andina Comercial 10');
    expect(el.querySelectorAll('.reglas li')).toHaveLength(2);
    expect(el.textContent).toContain('Liquidez');
    expect(el.textContent).toContain('1,90×'); // la liquidez se muestra en "veces"
    expect(el.textContent).toContain('36,5'); // el endeudamiento, como porcentaje
    expect(el.querySelector('.traza code')?.textContent).toContain('…'); // huella abreviada
    expect(el.querySelectorAll('.tabla-wrap tbody tr')).toHaveLength(2); // historial completo
    expect(el.textContent).toContain('Vigente');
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
