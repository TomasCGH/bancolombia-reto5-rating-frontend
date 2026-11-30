import { Rating } from './models';
import { formatoPorcentaje, formatoVeces } from './formato';

export const ORDEN_RATING: Rating[] = ['AAA', 'AA', 'A', 'BBB', 'BB', 'B', 'CCC', 'D'];

export type GrupoRiesgo = 'bajo' | 'moderado' | 'alto' | 'critico';

export interface InfoRating {
  grupo: GrupoRiesgo;
  /** Color pleno (gráficos, indicadores). */
  color: string;
  /** Fondo suave para insignias; el texto va en negro para mantener el contraste. */
  tinte: string;
}

/** El color nunca es el único portador de significado: siempre va con la letra del rating. */
export const INFO_RATING: Record<Rating, InfoRating> = {
  AAA: { grupo: 'bajo', color: '#0b7a5a', tinte: '#dff3ea' },
  AA: { grupo: 'bajo', color: '#2f9e73', tinte: '#e3f5ed' },
  A: { grupo: 'bajo', color: '#6bb86a', tinte: '#ecf6e4' },
  BBB: { grupo: 'moderado', color: '#e0b400', tinte: '#fbf1c9' },
  BB: { grupo: 'moderado', color: '#e89a1f', tinte: '#fcead0' },
  B: { grupo: 'alto', color: '#e0662e', tinte: '#fbe1d4' },
  CCC: { grupo: 'alto', color: '#cf3f2f', tinte: '#fadad5' },
  D: { grupo: 'critico', color: '#8f1d2c', tinte: '#f0d3d8' },
};

export interface InfoGrupo {
  id: GrupoRiesgo;
  etiqueta: string;
  ratings: Rating[];
  color: string;
}

export const GRUPOS: InfoGrupo[] = [
  { id: 'bajo', etiqueta: 'Riesgo bajo', ratings: ['AAA', 'AA', 'A'], color: '#0b7a5a' },
  { id: 'moderado', etiqueta: 'Riesgo moderado', ratings: ['BBB', 'BB'], color: '#e0b400' },
  { id: 'alto', etiqueta: 'Riesgo alto', ratings: ['B', 'CCC'], color: '#e0662e' },
  { id: 'critico', etiqueta: 'Riesgo crítico', ratings: ['D'], color: '#8f1d2c' },
];

export function etiquetaGrupo(r: Rating): string {
  return GRUPOS.find((g) => g.id === INFO_RATING[r].grupo)!.etiqueta;
}

/** Explicación en lenguaje simple de cada regla que usan las metodologías. */
export interface InfoRegla {
  titulo: string;
  descripcion: string;
  formato: 'veces' | 'porcentaje';
}

export const INFO_REGLAS: Record<string, InfoRegla> = {
  liquidez: {
    titulo: 'Liquidez',
    descripcion: 'Activo corriente ÷ pasivo corriente. ¿Puede pagar lo que vence pronto?',
    formato: 'veces',
  },
  endeudamiento: {
    titulo: 'Endeudamiento',
    descripcion:
      'Pasivo total ÷ activo total. ¿Qué parte de lo que tiene está financiada con deuda?',
    formato: 'porcentaje',
  },
  roa: {
    titulo: 'Rentabilidad del activo (ROA)',
    descripcion: 'Utilidad neta ÷ activo total. ¿Cuánto gana por cada peso invertido?',
    formato: 'porcentaje',
  },
  margen_neto: {
    titulo: 'Margen neto',
    descripcion: 'Utilidad neta ÷ ventas. ¿Cuánto le queda de cada peso vendido?',
    formato: 'porcentaje',
  },
  margen_ebitda: {
    titulo: 'Margen EBITDA',
    descripcion: 'EBITDA ÷ ventas. Lo que genera la operación, antes de intereses e impuestos.',
    formato: 'porcentaje',
  },
  cobertura_intereses: {
    titulo: 'Cobertura de intereses',
    descripcion: 'EBITDA ÷ gastos financieros. ¿Le alcanza lo que genera para pagar los intereses?',
    formato: 'veces',
  },
  crecimiento_ventas: {
    titulo: 'Crecimiento de ventas',
    descripcion: 'Ventas del año ÷ ventas del año anterior − 1. ¿Está creciendo o cayendo?',
    formato: 'porcentaje',
  },
};

export function infoRegla(nombre: string): InfoRegla {
  return INFO_REGLAS[nombre] ?? { titulo: nombre, descripcion: '', formato: 'veces' as const };
}

/** Misma escala que el backend (rating/base.py): puntaje mínimo para cada rating. */
export const LIMITES_RATING: [number, Rating][] = [
  [90, 'AAA'],
  [80, 'AA'],
  [70, 'A'],
  [60, 'BBB'],
  [50, 'BB'],
  [40, 'B'],
  [30, 'CCC'],
  [0, 'D'],
];

export function scoreARating(score: number): Rating {
  return LIMITES_RATING.find(([minimo]) => score >= minimo)?.[1] ?? 'D';
}

/** Un valor de una razón con su formato: «1,90×» o «36,5 %», según corresponda. */
export function formatearRazon(nombre: string, valor: number | null): string {
  if (valor === null || valor === undefined) return 'Sin dato';
  return infoRegla(nombre).formato === 'porcentaje'
    ? formatoPorcentaje(valor)
    : formatoVeces(valor);
}
