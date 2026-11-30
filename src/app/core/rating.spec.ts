import { describe, expect, it } from 'vitest';
import {
  GRUPOS,
  INFO_RATING,
  ORDEN_RATING,
  etiquetaGrupo,
  infoRegla,
  scoreARating,
} from './rating';

describe('scoreARating (misma escala que el backend)', () => {
  it.each([
    [100, 'AAA'],
    [90, 'AAA'],
    [89.99, 'AA'],
    [80, 'AA'],
    [79.9, 'A'],
    [70, 'A'],
    [69.9, 'BBB'],
    [60, 'BBB'],
    [59.9, 'BB'],
    [50, 'BB'],
    [49.9, 'B'],
    [40, 'B'],
    [39.9, 'CCC'],
    [30, 'CCC'],
    [29.9, 'D'],
    [0, 'D'],
  ])('score %s → %s', (score, esperado) => {
    expect(scoreARating(score)).toBe(esperado);
  });
});

describe('catálogo de ratings', () => {
  it('cada rating tiene color, tinte y grupo', () => {
    for (const r of ORDEN_RATING) {
      expect(INFO_RATING[r].color).toMatch(/^#[0-9a-f]{6}$/i);
      expect(INFO_RATING[r].tinte).toBeTruthy();
    }
  });

  it('los grupos cubren los 8 ratings exactamente una vez', () => {
    const todos = GRUPOS.flatMap((g) => g.ratings);
    expect([...todos].sort()).toEqual([...ORDEN_RATING].sort());
  });

  it('etiquetaGrupo devuelve el nivel de riesgo en español', () => {
    expect(etiquetaGrupo('AAA')).toBe('Riesgo bajo');
    expect(etiquetaGrupo('D')).toBe('Riesgo crítico');
  });
});

describe('infoRegla', () => {
  it('explica las reglas conocidas', () => {
    expect(infoRegla('liquidez').formato).toBe('veces');
    expect(infoRegla('endeudamiento').formato).toBe('porcentaje');
  });

  it('no se rompe con una regla desconocida (usa el nombre tal cual)', () => {
    expect(infoRegla('regla_nueva')).toEqual({
      titulo: 'regla_nueva',
      descripcion: '',
      formato: 'veces',
    });
  });
});
