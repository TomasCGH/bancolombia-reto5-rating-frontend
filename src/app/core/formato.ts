const ZONA = 'America/Bogota';

const entero = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 });
const decimal1 = new Intl.NumberFormat('es-CO', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const decimal2 = new Intl.NumberFormat('es-CO', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const pct = new Intl.NumberFormat('es-CO', {
  style: 'percent',
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const fechaHora = new Intl.DateTimeFormat('es-CO', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: ZONA,
});
const fechaCorta = new Intl.DateTimeFormat('es-CO', {
  day: '2-digit',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: ZONA,
});

export const formatoEntero = (n: number): string => entero.format(n);
export const formatoScore = (n: number): string => decimal1.format(n);
export const formatoPorcentaje = (fraccion: number): string => pct.format(fraccion);

/** Las razones tipo "veces" se muestran como 1,35×; el tope de cobertura (99) como "99×+". */
export function formatoVeces(n: number): string {
  return n >= 99 ? '99×+' : `${decimal2.format(n)}×`;
}

export const formatoFecha = (iso: string): string => fechaHora.format(new Date(iso));
export const formatoFechaCorta = (iso: string): string => fechaCorta.format(new Date(iso));

/** "dc6ca361a318…3974": suficiente para reconocerla sin ocupar toda la fila. */
export function abreviarHash(hash: string, cabeza = 10, cola = 6): string {
  return hash.length <= cabeza + cola + 1 ? hash : `${hash.slice(0, cabeza)}…${hash.slice(-cola)}`;
}
