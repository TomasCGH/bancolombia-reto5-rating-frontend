import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { CargaService, cargaInterceptor } from './carga';

describe('CargaService', () => {
  it('cuenta cargas en curso y nunca baja de cero', () => {
    const c = TestBed.inject(CargaService);
    expect(c.activa()).toBe(false);
    c.inicio();
    c.inicio();
    c.fin();
    expect(c.activa()).toBe(true);
    c.fin();
    c.fin(); // de más: no debe quedar en negativo
    expect(c.activa()).toBe(false);
    c.inicio();
    expect(c.activa()).toBe(true);
  });
});

describe('cargaInterceptor', () => {
  function montar() {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([cargaInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    return {
      http: TestBed.inject(HttpClient),
      ctrl: TestBed.inject(HttpTestingController),
      carga: TestBed.inject(CargaService),
    };
  }

  it('activa la carga durante la petición y la apaga al recibir la respuesta', () => {
    const { http, ctrl, carga } = montar();
    http.get('/x').subscribe();
    expect(carga.activa()).toBe(true);
    ctrl.expectOne('/x').flush({});
    expect(carga.activa()).toBe(false);
  });

  it('también la apaga cuando la petición falla', () => {
    const { http, ctrl, carga } = montar();
    http.get('/x').subscribe({ error: () => undefined });
    ctrl.expectOne('/x').flush('x', { status: 500, statusText: 'Error' });
    expect(carga.activa()).toBe(false);
  });
});
