import { describe, expect, it } from 'vitest';
import { RESUMEN, HISTORIAL } from '../testing/fixtures';
import {
  descripcionDistribucion,
  graficoDistribucion,
  graficoGrupos,
  graficoHistorial,
  graficoSectores,
} from './graficos';
import { INFO_RATING } from './rating';

describe('configuraciones de gráficos', () => {
  it('distribución: una barra por rating, en orden y con el color del rating', () => {
    const cfg = graficoDistribucion(RESUMEN);
    expect(cfg.data.labels).toEqual(['AAA', 'AA', 'A', 'BBB', 'BB', 'B', 'CCC', 'D']);
    expect(cfg.data.datasets[0].data).toEqual([4, 1, 1, 1, 0, 1, 0, 2]);
    expect(cfg.data.datasets[0].backgroundColor).toContain(INFO_RATING.AAA.color);
  });

  it('dona: los grupos de riesgo suman todas las empresas calificadas', () => {
    const datos = graficoGrupos(RESUMEN).data.datasets[0].data as number[];
    expect(datos.reduce((a, b) => a + b, 0)).toBe(RESUMEN.calificadas);
    expect(datos).toEqual([6, 1, 1, 2]); // bajo (AAA+AA+A), moderado (BBB+BB), alto (B+CCC), crítico (D)
  });

  it('sectores: color según el rating del score promedio', () => {
    const cfg = graficoSectores(RESUMEN);
    expect(cfg.data.labels).toEqual(['AGRO', 'COMERCIO']);
    expect(cfg.data.datasets[0].backgroundColor).toEqual([
      INFO_RATING.A.color,
      INFO_RATING.BB.color,
    ]);
    expect(cfg.options?.indexAxis).toBe('y');
  });

  it('historial: va de la ejecución más antigua a la más reciente', () => {
    const cfg = graficoHistorial(HISTORIAL.historial);
    expect(cfg.data.datasets[0].data).toEqual([61.0, 88.4]);
  });

  it('descripción accesible lista cada rating con su cantidad', () => {
    expect(descripcionDistribucion(RESUMEN)).toBe(
      'Empresas por rating: AAA 4, AA 1, A 1, BBB 1, BB 0, B 1, CCC 0, D 2.',
    );
  });
});
