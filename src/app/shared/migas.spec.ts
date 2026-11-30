import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { Migas } from './migas';

describe('Migas', () => {
  it('enlaza todas menos la última, que marca la página actual', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const f = TestBed.createComponent(Migas);
    f.componentRef.setInput('items', [
      { texto: 'Inicio', ruta: '/' },
      { texto: 'Empresas', ruta: '/empresas' },
      { texto: 'Andina' },
    ]);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;

    expect(el.querySelector('nav')?.getAttribute('aria-label')).toBe('Ruta de navegación');
    expect([...el.querySelectorAll('a')].map((a) => a.textContent)).toEqual(['Inicio', 'Empresas']);
    expect(el.querySelector('[aria-current="page"]')?.textContent).toBe('Andina');
  });
});
