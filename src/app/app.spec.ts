import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { App } from './app';

describe('App (estructura general)', () => {
  it('muestra navegación, aviso de prototipo y aviso de no afiliación', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const f = TestBed.createComponent(App);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;

    expect(el.querySelector('a.salto, a[href="#contenido"]')).toBeTruthy(); // enlace "saltar al contenido"
    const enlaces = [...el.querySelectorAll('nav a')].map((a) => a.textContent?.trim());
    expect(enlaces).toEqual(expect.arrayContaining(['Panorama', 'Empresas']));
    expect(el.textContent).toContain('datos 100 % sintéticos');
    expect(el.textContent).toContain('No es un producto');
  });
});
