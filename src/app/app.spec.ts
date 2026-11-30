import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { App } from './app';
import { CargaService } from './core/carga';

function montar() {
  TestBed.configureTestingModule({ providers: [provideRouter([])] });
  const f = TestBed.createComponent(App);
  f.detectChanges();
  return { f, el: f.nativeElement as HTMLElement };
}

describe('App (estructura general)', () => {
  it('muestra navegación, aviso de prototipo y aviso de no afiliación', () => {
    const { el } = montar();
    expect(el.querySelector('a[href="#contenido"]')).toBeTruthy(); // enlace "saltar al contenido"
    const enlaces = [...el.querySelectorAll('nav[aria-label="Principal"] a')].map((a) =>
      a.textContent?.trim(),
    );
    expect(enlaces).toEqual(['Inicio', 'Empresas', 'Metodologías', 'Comparar']);
    expect(el.textContent).toContain('datos 100 % sintéticos');
    expect(el.textContent).toContain('No es un producto');
  });

  it('la barra de colores aparece solo mientras hay algo cargando', () => {
    const { f, el } = montar();
    const carga = TestBed.inject(CargaService);
    expect(el.querySelector('[role="progressbar"]')).toBeNull();

    carga.inicio();
    f.detectChanges();
    expect(el.querySelector('[role="progressbar"]')).toBeTruthy();

    carga.fin();
    f.detectChanges();
    expect(el.querySelector('[role="progressbar"]')).toBeNull();
  });
});
