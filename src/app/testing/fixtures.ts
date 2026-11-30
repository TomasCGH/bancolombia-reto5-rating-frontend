import { Calificacion, HistorialEmpresa, MetodologiaInfo, Resumen } from '../core/models';

export const RESUMEN: Resumen = {
  total_empresas: 10,
  calificadas: 10,
  score_promedio: 72.5,
  ultima_ejecucion: '2026-11-30T00:54:55+00:00',
  distribucion_rating: [
    { rating: 'AAA', empresas: 4 },
    { rating: 'AA', empresas: 1 },
    { rating: 'A', empresas: 1 },
    { rating: 'BBB', empresas: 1 },
    { rating: 'BB', empresas: 0 },
    { rating: 'B', empresas: 1 },
    { rating: 'CCC', empresas: 0 },
    { rating: 'D', empresas: 2 },
  ],
  por_sector: [
    { sector: 'AGRO', empresas: 6, score_promedio: 75.2 },
    { sector: 'COMERCIO', empresas: 4, score_promedio: 55.0 },
  ],
  por_metodologia: [
    { metodologia: 'CORPORATIVA', version: 2, empresas: 6 },
    { metodologia: 'PYME', version: 1, empresas: 4 },
  ],
};

export function calificacion(parcial: Partial<Calificacion> = {}): Calificacion {
  return {
    id: 1,
    metodologia: 'PYME',
    version: 1,
    anio_base: 2025,
    score: 88.4,
    rating: 'AA',
    ejecutado_por: 'tomas.gomez',
    ejecutado_en: '2026-11-30T00:54:55+00:00',
    input_hash: 'a'.repeat(64),
    detalle: {
      metodologia: { codigo: 'PYME', version: 1 },
      razones: {
        liquidez: 1.9,
        endeudamiento: 0.365,
        roa: 0.05,
        margen_neto: 0.096,
        margen_ebitda: 0.12,
        cobertura_intereses: 120,
        crecimiento_ventas: 0.164,
      },
      reglas: [
        { nombre: 'liquidez', valor: 1.9, puntos: 30, maximo: 30 },
        { nombre: 'endeudamiento', valor: 0.365, puntos: 10, maximo: 20 },
      ],
    },
    ...parcial,
  };
}

export const HISTORIAL: HistorialEmpresa = {
  empresa: {
    nit: '900000010-0',
    razon_social: 'Andina Comercial 10 S.A.S.',
    sector: 'SERVICIOS',
    tamano: 'PYME',
    ciudad: 'Bucaramanga',
  },
  historial: [
    calificacion({ id: 2, score: 88.4, rating: 'AA', ejecutado_en: '2026-11-30T12:00:00+00:00' }),
    calificacion({
      id: 1,
      score: 61.0,
      rating: 'BBB',
      metodologia: 'CORPORATIVA',
      ejecutado_en: '2026-11-29T12:00:00+00:00',
    }),
  ],
};

export const METODOLOGIAS: MetodologiaInfo[] = [
  {
    codigo: 'CORPORATIVA',
    version: 1,
    nombre: 'Corporativa (empresas medianas y grandes)',
    descripcion: 'v1',
    empresas: 0,
    reglas: [
      { nombre: 'liquidez', malo: 0.8, bueno: 1.8, maximo: 20 },
      { nombre: 'endeudamiento', malo: 0.8, bueno: 0.4, maximo: 80 },
    ],
  },
  {
    codigo: 'CORPORATIVA',
    version: 2,
    nombre: 'Corporativa (empresas medianas y grandes)',
    descripcion: 'v2',
    empresas: 6,
    reglas: [
      { nombre: 'liquidez', malo: 0.8, bueno: 1.8, maximo: 15 },
      { nombre: 'endeudamiento', malo: 0.75, bueno: 0.35, maximo: 85 },
    ],
  },
  {
    codigo: 'PYME',
    version: 1,
    nombre: 'Pyme',
    descripcion: 'Reglas simples',
    empresas: 4,
    reglas: [
      { nombre: 'liquidez', malo: 0.7, bueno: 1.5, maximo: 30 },
      { nombre: 'endeudamiento', malo: 0.9, bueno: 0.5, maximo: 70 },
    ],
  },
];
