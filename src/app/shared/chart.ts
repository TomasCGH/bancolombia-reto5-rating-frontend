import {
  Component,
  DestroyRef,
  ElementRef,
  InjectionToken,
  effect,
  inject,
  input,
  signal,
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

/** Cuándo se comprueba que el gráfico quedó con medida, contado desde que se crea. */
const COMPROBAR_TAMANO_MS = 120;
/** La animación de entrada dura 700 ms: pasada esa marca se comprueba que el lienzo no esté vacío. */
const COMPROBAR_DIBUJO_MS = 1000;
const MAX_INTENTOS = 3;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Config = ChartConfiguration<any, any, any>;

/**
 * Cómo se crea un gráfico. Se inyecta (en vez de llamar a `new Chart` directamente) para que las pruebas
 * puedan sustituirlo por uno falso que falle o nazca sin tamaño a voluntad.
 */
export type FabricaGrafico = (lienzo: HTMLCanvasElement, config: Config) => Chart;
export const FABRICA_GRAFICO = new InjectionToken<FabricaGrafico>('FABRICA_GRAFICO', {
  providedIn: 'root',
  factory: () => (lienzo, config) => new Chart(lienzo, config),
});

/**
 * ¿El lienzo está completamente transparente? Se copia a una miniatura de 32×32 y se miran sus
 * píxeles: es barato y no depende de por qué quedó vacío. Si no se puede comprobar, se asume que está bien.
 */
function lienzoVacio(el: HTMLCanvasElement): boolean {
  try {
    if (!el.width || !el.height) return true;
    const mini = document.createElement('canvas');
    mini.width = 32;
    mini.height = 32;
    const ctx = mini.getContext('2d', { willReadFrequently: true });
    if (!ctx) return false;
    ctx.drawImage(el, 0, 0, 32, 32);
    const datos = ctx.getImageData(0, 0, 32, 32).data;
    for (let i = 3; i < datos.length; i += 4) if (datos[i] !== 0) return false;
    return true;
  } catch {
    return false;
  }
}

/**
 * Envuelve Chart.js: recibe una configuración y la dibuja. Cuando la configuración cambia,
 * destruye el gráfico anterior y crea el nuevo, sin dejar lienzos huérfanos.
 *
 * Es defensivo a propósito: un gráfico vacío se ve como una página rota y «a veces» es difícil de
 * reproducir (depende del orden en que el navegador mide el contenedor y pinta el lienzo). Por eso:
 *  - si crear el gráfico falla, se reintenta (hasta 3 veces) y, si no se logra, se avisa en pantalla;
 *  - si nace sin tamaño (el contenedor aún no estaba medido), se vuelve a medir y, si hace falta, se recrea;
 *  - al terminar la animación se comprueba que el lienzo tenga algo dibujado; si está vacío, se recrea
 *    el gráfico desde cero (sin animación) sea cual sea la causa;
 *  - al volver a la pestaña, al restaurar la página desde la caché o al recuperar el lienzo tras perderlo
 *    el navegador, se hace la misma comprobación.
 * Cada reparación deja un aviso en la consola, para poder ver si ocurre.
 */
@Component({
  selector: 'app-chart',
  template: `
    <div class="chart" #contenedor>
      <canvas #lienzo role="img" [attr.aria-label]="descripcion()"></canvas>
      @if (fallo()) {
        <p class="fallo" role="alert">
          No se pudo dibujar este gráfico. Recarga la página para intentarlo de nuevo.
        </p>
      }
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
    .fallo {
      position: absolute;
      inset: 0;
      display: grid;
      place-items: center;
      text-align: center;
      padding: 1rem;
      color: var(--muted);
    }
  `,
})
export class ChartComponent {
  readonly config = input.required<Config>();
  readonly altura = input(280);
  readonly descripcion = input('');

  protected readonly fallo = signal(false);

  private readonly lienzo = viewChild<ElementRef<HTMLCanvasElement>>('lienzo');
  private readonly contenedor = viewChild<ElementRef<HTMLDivElement>>('contenedor');
  private readonly fabrica = inject(FABRICA_GRAFICO);
  private grafico?: Chart;
  private destino?: { el: HTMLCanvasElement; cfg: Config };
  private temporizadores: ReturnType<typeof setTimeout>[] = [];

  constructor() {
    configurarPorDefecto();

    const alVolverAVer = () => {
      if (document.visibilityState !== 'hidden') this.alReaparecer();
    };
    const alRestaurarPagina = (e: PageTransitionEvent) => {
      if (e.persisted) this.alReaparecer();
    };
    document.addEventListener('visibilitychange', alVolverAVer);
    window.addEventListener('pageshow', alRestaurarPagina);

    // Si el navegador descarta la memoria del lienzo (poca memoria gráfica), avisa al recuperarla.
    let lienzoEscuchado: HTMLCanvasElement | undefined;
    const alRecuperarLienzo = () => this.alReaparecer();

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
        if (lienzoEscuchado !== el) {
          lienzoEscuchado?.removeEventListener('contextrestored', alRecuperarLienzo);
          el.addEventListener('contextrestored', alRecuperarLienzo);
          lienzoEscuchado = el;
        }
        this.limpiar();
        this.fallo.set(false);
        this.destino = { el, cfg };
        this.crear(1);
      });
    });

    inject(DestroyRef).onDestroy(() => {
      document.removeEventListener('visibilitychange', alVolverAVer);
      window.removeEventListener('pageshow', alRestaurarPagina);
      lienzoEscuchado?.removeEventListener('contextrestored', alRecuperarLienzo);
      this.limpiar();
    });
  }

  private crear(intento: number): void {
    const d = this.destino;
    if (!d) return;
    // En una reparación no se repite la animación de entrada: el gráfico debe aparecer ya hecho.
    const cfg: Config =
      intento > 1 ? { ...d.cfg, options: { ...d.cfg.options, animation: false } } : d.cfg;
    try {
      this.grafico = this.fabrica(d.el, cfg);
    } catch (error) {
      this.grafico = undefined;
      console.error(`No se pudo crear el gráfico (intento ${intento} de ${MAX_INTENTOS})`, error);
      this.reintentar(intento);
      return;
    }
    this.programar(() => this.comprobarTamano(intento), COMPROBAR_TAMANO_MS);
    this.programar(() => this.comprobarDibujo(intento), COMPROBAR_DIBUJO_MS);
  }

  private comprobarTamano(intento: number): void {
    const g = this.grafico;
    if (!g || (g.width && g.height)) return;
    g.resize();
    if (g.width && g.height) {
      console.warn('Gráfico reparado: se creó sin tamaño y se volvió a medir.');
      return;
    }
    console.warn('Gráfico sin tamaño: se vuelve a crear.');
    this.reintentar(intento);
  }

  private comprobarDibujo(intento: number): void {
    if (!this.grafico || !this.destino || !lienzoVacio(this.destino.el)) return;
    console.warn('Gráfico con el lienzo vacío: se vuelve a crear.');
    this.reintentar(intento);
  }

  /** La pestaña o la página volvieron a verse: se vuelve a medir y se repara si el lienzo quedó vacío. */
  private alReaparecer(): void {
    const g = this.grafico;
    if (!g || !this.destino) return;
    try {
      g.resize();
    } catch (error) {
      console.error('No se pudo volver a medir el gráfico', error);
    }
    if (lienzoVacio(this.destino.el)) {
      console.warn('Gráfico vacío al volver a verlo: se vuelve a crear.');
      this.reintentar(1);
    }
  }

  private reintentar(intento: number): void {
    this.cancelarTemporizadores();
    this.grafico?.destroy();
    this.grafico = undefined;
    if (intento >= MAX_INTENTOS) {
      this.fallo.set(true);
      return;
    }
    this.programar(() => this.crear(intento + 1), 100 * intento);
  }

  private programar(fn: () => void, ms: number): void {
    this.temporizadores.push(setTimeout(fn, ms));
  }

  private cancelarTemporizadores(): void {
    for (const t of this.temporizadores) clearTimeout(t);
    this.temporizadores = [];
  }

  private limpiar(): void {
    this.cancelarTemporizadores();
    this.grafico?.destroy();
    this.grafico = undefined;
  }
}
