import type { ChartConfiguration } from 'chart.js';
import { Calificacion, Resumen } from './models';
import { GRUPOS, INFO_RATING, ORDEN_RATING, scoreARating } from './rating';
import { formatoFechaCorta, formatoScore } from './formato';

const TINTA = '#0f0f0f';
const LINEA = '#e3e3df';
const MUTED = '#5b5b57';

/** Barras verticales: cuántas empresas hay en cada rating, con el color de su grupo de riesgo. */
export function graficoDistribucion(r: Resumen): ChartConfiguration<'bar'> {
  const total = r.calificadas || 1;
  return {
    type: 'bar',
    data: {
      labels: r.distribucion_rating.map((d) => d.rating),
      datasets: [
        {
          data: r.distribucion_rating.map((d) => d.empresas),
          backgroundColor: r.distribucion_rating.map((d) => INFO_RATING[d.rating].color),
          borderRadius: 8,
          borderSkipped: false,
          maxBarThickness: 56,
        },
      ],
    },
    options: {
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            title: (items) => `Rating ${items[0].label}`,
            label: (item) => {
              const n = Number(item.raw);
              return `${n} empresas (${Math.round((n / total) * 100)} %)`;
            },
          },
        },
      },
      scales: {
        x: { grid: { display: false }, ticks: { color: TINTA, font: { weight: 600 } } },
        y: { beginAtZero: true, ticks: { precision: 0, color: MUTED }, grid: { color: LINEA } },
      },
    },
  };
}

/** Dona: las empresas agrupadas por nivel de riesgo. */
export function graficoGrupos(r: Resumen): ChartConfiguration<'doughnut'> {
  const porRating = new Map(r.distribucion_rating.map((d) => [d.rating, d.empresas]));
  const sumas = GRUPOS.map((g) => g.ratings.reduce((s, x) => s + (porRating.get(x) ?? 0), 0));
  return {
    type: 'doughnut',
    data: {
      labels: GRUPOS.map((g) => g.etiqueta),
      datasets: [
        {
          data: sumas,
          backgroundColor: GRUPOS.map((g) => g.color),
          borderColor: '#fff',
          borderWidth: 3,
          hoverOffset: 6,
        },
      ],
    },
    options: {
      maintainAspectRatio: false,
      cutout: '66%',
      plugins: {
        legend: {
          position: 'bottom',
          labels: { usePointStyle: true, boxWidth: 8, color: TINTA, padding: 16 },
        },
        tooltip: { callbacks: { label: (item) => ` ${item.label}: ${item.raw} empresas` } },
      },
    },
  };
}

/** Barras horizontales: score promedio por sector (0 a 100). */
export function graficoSectores(r: Resumen): ChartConfiguration<'bar'> {
  return {
    type: 'bar',
    data: {
      labels: r.por_sector.map((s) => s.sector),
      datasets: [
        {
          data: r.por_sector.map((s) => s.score_promedio),
          // mismo color que el rating que le corresponde a ese score promedio
          backgroundColor: r.por_sector.map(
            (s) => INFO_RATING[scoreARating(s.score_promedio)].color,
          ),
          borderRadius: 8,
          borderSkipped: false,
          maxBarThickness: 28,
        },
      ],
    },
    options: {
      indexAxis: 'y',
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (item) => {
              const s = r.por_sector[item.dataIndex];
              return `Score promedio ${formatoScore(s.score_promedio)} · ${s.empresas} empresas`;
            },
          },
        },
      },
      scales: {
        x: { min: 0, max: 100, grid: { color: LINEA }, ticks: { color: MUTED } },
        y: { grid: { display: false }, ticks: { color: TINTA, font: { weight: 600 } } },
      },
    },
  };
}

/** Línea: cómo cambió el score de una empresa entre ejecuciones (más antigua a más reciente). */
export function graficoHistorial(historial: Calificacion[]): ChartConfiguration<'line'> {
  const orden = [...historial].reverse();
  return {
    type: 'line',
    data: {
      labels: orden.map((h) => formatoFechaCorta(h.ejecutado_en)),
      datasets: [
        {
          data: orden.map((h) => h.score),
          borderColor: TINTA,
          backgroundColor: 'rgba(15,15,15,.06)',
          fill: true,
          tension: 0.3,
          pointRadius: 7,
          pointHoverRadius: 9,
          pointBackgroundColor: orden.map((h) => INFO_RATING[h.rating].color),
          pointBorderColor: '#fff',
          pointBorderWidth: 2,
        },
      ],
    },
    options: {
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (item) => {
              const h = orden[item.dataIndex];
              return `Score ${formatoScore(h.score)} · ${h.rating} · ${h.metodologia} v${h.version}`;
            },
          },
        },
      },
      scales: {
        x: { grid: { display: false }, ticks: { color: MUTED } },
        y: { min: 0, max: 100, grid: { color: LINEA }, ticks: { color: MUTED } },
      },
    },
  };
}

/** Texto alternativo: lo que un lector de pantalla necesita en lugar de ver el gráfico. */
export function descripcionDistribucion(r: Resumen): string {
  return (
    'Empresas por rating: ' +
    r.distribucion_rating.map((d) => `${d.rating} ${d.empresas}`).join(', ') +
    '.'
  );
}

export { ORDEN_RATING };
