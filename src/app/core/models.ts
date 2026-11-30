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
