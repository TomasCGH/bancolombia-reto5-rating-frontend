import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { calificacion, METODOLOGIAS } from '../testing/fixtures';
import { Simulador } from './simulador';

const resultado = (score: number, rating: string) => ({
  metodologia: { codigo: 'PYME', version: 1 },
  score,
  rating,
  reglas: [
    { nombre: 'liquidez', valor: 1.9, puntos: score * 0.3, maximo: 30 },
    { nombre: 'endeudamiento', valor: 0.4, puntos: score * 0.7, maximo: 70 },
  ],
});

describe('Simulador', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => vi.useRealTimers());

  function montar() {
    const f = TestBed.createComponent(Simulador);
    const real = calificacion().detalle.razones;
    f.componentRef.setInput('codigo', 'PYME');
    f.componentRef.setInput('version', 1);
    f.componentRef.setInput('razones', { ...real, endeudamiento: 0.6 });
    f.componentRef.setInput('scoreReal', 50);
    f.componentRef.setInput('ratingReal', 'BB');
    f.detectChanges();
    TestBed.tick();
    http.expectOne((r) => r.url.endsWith('/api/metodologias')).flush(METODOLOGIAS);
    f.detectChanges();
    TestBed.tick();
    return { f, el: f.nativeElement as HTMLElement };
  }

  function simulaciones() {
    vi.advanceTimersByTime(130); // pausa de 120 ms mientras se arrastra
    return http.match((r) => r.url.endsWith('/api/simular'));
  }

  it('carga la metodología de la empresa y crea un control por cada una de sus reglas', () => {
    const { el } = montar();
    const controles = el.querySelectorAll('input[type="range"]');
    expect(controles).toHaveLength(2); // PYME fixture: liquidez y endeudamiento
    expect(el.textContent).toContain('Mueve los números');
  });

  it('empieza con las razones reales y pide el cálculo al backend', () => {
    montar();
    const [req] = simulaciones();
    expect(req.request.params.get('codigo')).toBe('PYME');
    expect(req.request.params.get('version')).toBe('1');
    expect(req.request.params.get('endeudamiento')).toBe('0.6');
    expect(req.request.params.has('crecimiento_ventas')).toBe(true); // el valor real existe en el fixture
    req.flush(resultado(50, 'BB'));
  });

  it('al mover un control pide un cálculo nuevo y muestra el cambio de score y de rating', () => {
    const { f, el } = montar();
    simulaciones()[0].flush(resultado(50, 'BB'));
    f.detectChanges();
    expect(el.textContent).toContain('Igual que el resultado real');

    const liquidez = el.querySelector('#sim-liquidez') as HTMLInputElement;
    liquidez.value = '1.8';
    liquidez.dispatchEvent(new Event('input'));
    f.detectChanges();
    TestBed.tick();

    const [req] = simulaciones();
    expect(req.request.params.get('liquidez')).toBe('1.8');
    req.flush(resultado(90, 'AAA'));
    f.detectChanges();

    expect(el.textContent).toContain('puntos más que el real');
    expect(el.textContent).toContain('pasaría de');
    expect(el.querySelector('.sim__resultado')?.textContent).toContain('AAA');
  });

  it('«Restablecer» vuelve a los valores reales', () => {
    const { f, el } = montar();
    simulaciones()[0].flush(resultado(50, 'BB'));
    f.detectChanges();
    const boton = [...el.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Restablecer'),
    ) as HTMLButtonElement;
    expect(boton.disabled).toBe(true); // nada que restablecer todavía

    const liquidez = el.querySelector('#sim-liquidez') as HTMLInputElement;
    liquidez.value = '1.8';
    liquidez.dispatchEvent(new Event('input'));
    f.detectChanges();
    TestBed.tick();
    simulaciones()[0].flush(resultado(90, 'AAA'));
    f.detectChanges();
    expect(boton.disabled).toBe(false);

    boton.click();
    f.detectChanges();
    TestBed.tick();
    const [req] = simulaciones();
    expect(Number(req.request.params.get('liquidez'))).toBeCloseTo(1.9, 1); // acotado al rango del control
    req.flush(resultado(50, 'BB'));
  });

  it('si el backend no responde muestra un aviso claro', () => {
    const f = TestBed.createComponent(Simulador);
    f.componentRef.setInput('codigo', 'PYME');
    f.componentRef.setInput('version', 1);
    f.componentRef.setInput('razones', calificacion().detalle.razones);
    f.componentRef.setInput('scoreReal', 50);
    f.componentRef.setInput('ratingReal', 'BB');
    f.detectChanges();
    TestBed.tick();
    http
      .expectOne((r) => r.url.endsWith('/api/metodologias'))
      .flush('x', { status: 500, statusText: 'Error' });
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).textContent).toContain('No pudimos usar el simulador');
  });
});
