import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ApiService } from './api.service';
import { API_URL } from './config';

describe('ApiService', () => {
  let api: ApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: 'http://api.test' },
      ],
    });
    api = TestBed.inject(ApiService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('resumen() consulta /api/resumen', () => {
    api.resumen().subscribe();
    http.expectOne('http://api.test/api/resumen').flush({});
  });

  it('buscar() envía q y limite', () => {
    api.buscar('Andina', 50).subscribe();
    const req = http.expectOne((r) => r.url === 'http://api.test/api/empresas');
    expect(req.request.params.get('q')).toBe('Andina');
    expect(req.request.params.get('limite')).toBe('50');
    req.flush([]);
  });

  it('calificaciones() solo envía los filtros con valor', () => {
    api
      .calificaciones({ sector: '', rating: 'AAA', orden: 'peor', limite: 20, desplazamiento: 0 })
      .subscribe();
    const req = http.expectOne((r) => r.url === 'http://api.test/api/calificaciones');
    expect(req.request.params.has('sector')).toBe(false);
    expect(req.request.params.get('rating')).toBe('AAA');
    expect(req.request.params.get('orden')).toBe('peor');
    expect(req.request.params.get('limite')).toBe('20');
    expect(req.request.params.get('desplazamiento')).toBe('0');
    req.flush({ total: 0, items: [] });
  });

  it('historial() consulta /api/rating?nit=', () => {
    api.historial('900000010-0').subscribe();
    const req = http.expectOne((r) => r.url === 'http://api.test/api/rating');
    expect(req.request.params.get('nit')).toBe('900000010-0');
    req.flush({});
  });
});
