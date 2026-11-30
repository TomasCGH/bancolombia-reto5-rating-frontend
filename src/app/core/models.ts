/** Tipos que reflejan las respuestas JSON del backend (ver README del repositorio del backend). */

export type Rating = 'AAA' | 'AA' | 'A' | 'BBB' | 'BB' | 'B' | 'CCC' | 'D';

export interface Razones {
  liquidez: number;
  endeudamiento: number;
  roa: number;
  margen_neto: number;
  margen_ebitda: number;
  cobertura_intereses: number;
  crecimiento_ventas: number | null;
}

export interface Regla {
  nombre: string;
  valor: number | null;
  puntos: number;
  maximo: number;
}

export interface DetalleCalificacion {
  metodologia: { codigo: string; version: number };
  razones: Razones;
  reglas: Regla[];
}

export interface Calificacion {
  id: number;
  metodologia: string;
  version: number;
  anio_base: number;
  score: number;
  rating: Rating;
  ejecutado_por: string;
  ejecutado_en: string;
  input_hash: string;
  detalle: DetalleCalificacion;
}

export interface Empresa {
  nit: string;
  razon_social: string;
  sector: string;
  tamano: string;
  ciudad: string;
}

export interface HistorialEmpresa {
  empresa: Empresa;
  historial: Calificacion[];
}

export interface EmpresaBusqueda {
  nit: string;
  razon_social: string;
  sector: string;
  tamano: string;
  score: number | null;
  rating: Rating | null;
}

export interface ItemCalificacion extends Empresa {
  score: number;
  rating: Rating;
  ejecutado_en: string;
}

export interface PaginaCalificaciones {
  total: number;
  items: ItemCalificacion[];
}

export interface FiltroCalificaciones {
  sector?: string;
  rating?: string;
  limite?: number;
  desplazamiento?: number;
  orden?: 'mejor' | 'peor';
}

export interface Resumen {
  total_empresas: number;
  calificadas: number;
  score_promedio: number | null;
  ultima_ejecucion: string | null;
  distribucion_rating: { rating: Rating; empresas: number }[];
  por_sector: { sector: string; empresas: number; score_promedio: number }[];
  por_metodologia: { metodologia: string; version: number; empresas: number }[];
}

/** Una regla de una metodología: `malo` da 0 puntos, `bueno` da `maximo` puntos. */
export interface ReglaMetodologia {
  nombre: string;
  malo: number;
  bueno: number;
  maximo: number;
}

export interface MetodologiaInfo {
  codigo: string;
  version: number;
  nombre: string;
  descripcion: string;
  empresas: number;
  reglas: ReglaMetodologia[];
}

export type NombreRazon = keyof Razones;

/** Razones financieras que se envían al simulador (crecimiento_ventas puede faltar). */
export type RazonesSimuladas = { [K in NombreRazon]: number | null };

export interface Simulacion {
  metodologia: { codigo: string; version: number };
  score: number;
  rating: Rating;
  reglas: Regla[];
}
