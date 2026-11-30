import { describe, expect, it } from 'vitest';
import {
  abreviarHash,
  formatoEntero,
  formatoFecha,
  formatoPorcentaje,
  formatoScore,
  formatoVeces,
} from './formato';

describe('formato (es-CO)', () => {
  it('usa coma decimal', () => {
    expect(formatoScore(67.3)).toBe('67,3');
    expect(formatoPorcentaje(0.55)).toMatch(/^55,0\s?%$/);
  });

  it('formatea enteros', () => {
    expect(formatoEntero(200)).toBe('200');
  });

  it('muestra las razones en veces y el tope de cobertura como 99×+', () => {
    expect(formatoVeces(1.9)).toBe('1,90×');
    expect(formatoVeces(99)).toBe('99×+');
    expect(formatoVeces(250)).toBe('99×+');
  });

  it('convierte la hora UTC a hora de Bogotá (UTC−5)', () => {
    // 00:54 UTC del 30/nov es 19:54 del 29/nov en Bogotá
    const texto = formatoFecha('2026-11-30T00:54:55+00:00');
    expect(texto).toContain('29');
    expect(texto).toMatch(/7:54/);
  });

  it('abrevia huellas largas y respeta las cortas', () => {
    const h = 'abcdef0123456789'.repeat(4);
    expect(abreviarHash(h)).toBe(`${h.slice(0, 10)}…${h.slice(-6)}`);
    expect(abreviarHash('corta')).toBe('corta');
  });
});
