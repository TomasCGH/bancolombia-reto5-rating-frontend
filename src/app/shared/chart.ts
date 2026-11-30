import {
  Component,
  DestroyRef,
  ElementRef,
  effect,
  inject,
  input,
  untracked,
  viewChild,
} from '@angular/core';
import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  ChartConfiguration,
  DoughnutController,
  Filler,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
  Legend,
} from 'chart.js';

Chart.register(
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  DoughnutController,
  Filler,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
  Legend,
);

let configurado = false;
function configurarPorDefecto(): void {
  if (configurado || typeof document === 'undefined') return;
  configurado = true;
  Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;
  Chart.defaults.color = '#2b2b2b';
  const sinMovimiento =
    typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  Chart.defaults.animation = sinMovimiento ? false : { duration: 700, easing: 'easeOutQuart' };
}

/**
 * Envuelve Chart.js: recibe una configuración y la dibuja. Cuando la configuración cambia,
 * destruye el gráfico anterior y crea el nuevo, sin dejar lienzos huérfanos.
 */
@Component({
  selector: 'app-chart',
  template: `
    <div class="chart" #contenedor>
      <canvas #lienzo role="img" [attr.aria-label]="descripcion()"></canvas>
    </div>
  `,
  styles: `
    :host {
      display: block;
    }
    .chart {
      position: relative;
      width: 100%;
    }
  `,
})
export class ChartComponent {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  readonly config = input.required<ChartConfiguration<any, any, any>>();
  readonly altura = input(280);
  readonly descripcion = input('');

  private readonly lienzo = viewChild<ElementRef<HTMLCanvasElement>>('lienzo');
  private readonly contenedor = viewChild<ElementRef<HTMLDivElement>>('contenedor');
  private grafico?: Chart;

  constructor() {
    configurarPorDefecto();
    effect(() => {
      const cfg = this.config();
      const el = this.lienzo()?.nativeElement;
      const caja = this.contenedor()?.nativeElement;
      const alto = this.altura();
      if (!el || !caja) return;
      untracked(() => {
        // La altura se fija aquí, antes de crear el gráfico: Chart.js mide el contenedor al
        // construirse y, si todavía no tiene alto, cae a 150 px.
        caja.style.height = `${alto}px`;
        this.grafico?.destroy();
        this.grafico = new Chart(el, cfg);
      });
    });
    inject(DestroyRef).onDestroy(() => this.grafico?.destroy());
  }
}
