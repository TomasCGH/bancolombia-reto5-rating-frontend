import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ChartComponent, FABRICA_GRAFICO, FabricaGrafico } from './chart';

/** Gráfico falso: se puede hacer fallar al crearse o hacerlo nacer sin tamaño. (Se inyecta; no se usa `vi.mock`, que no es fiable si otro archivo ya cargó el módulo real.) */
const h = vi.hoisted(() => {
  const estado = { fallar: 0, ancho: 400 };
  const instancias: FalsoChart[] = [];
  class FalsoChart {
    width: number;
    height: number;
    destroy = vi.fn();
    resize = vi.fn();
    update = vi.fn();
    constructor(
      public canvas: unknown,
      public cfg: unknown,
    ) {
      if (estado.fallar > 0) {
        estado.fallar--;
        throw new Error('no se pudo crear');
      }
      this.width = estado.ancho;
      this.height = estado.ancho ? 300 : 0;
      instancias.push(this);
    }
  }
  return { FalsoChart, estado, instancias };
});

/** Lo que «ve» la comprobación del lienzo: vacío (todo transparente) o con algo dibujado. */
const lienzo = { vacio: false };

const cfg = (etiqueta: string) => ({ type: 'bar', data: { labels: [etiqueta], datasets: [] } });

describe('ChartComponent', () => {
  let consola: ReturnType<typeof vi.spyOn>[];

  beforeEach(() => {
    vi.useFakeTimers();
    h.estado.fallar = 0;
    h.estado.ancho = 400;
    h.instancias.length = 0;
    lienzo.vacio = false;
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation((() => ({
      drawImage: vi.fn(),
      getImageData: () => {
        const datos = new Uint8ClampedArray(32 * 32 * 4);
        if (!lienzo.vacio) datos[3] = 255; // un píxel opaco = hay algo dibujado
        return { data: datos };
      },
    })) as unknown as typeof HTMLCanvasElement.prototype.getContext);
    consola = [
      vi.spyOn(console, 'error').mockImplementation(() => undefined),
      vi.spyOn(console, 'warn').mockImplementation(() => undefined),
    ];
  });
  afterEach(() => {
    vi.useRealTimers();
    consola.forEach((c) => c.mockRestore());
    vi.restoreAllMocks();
  });

  function montar(config = cfg('a'), altura = 300) {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: FABRICA_GRAFICO,
          useValue: ((lienzo: unknown, c: unknown) =>
            new h.FalsoChart(lienzo, c)) as unknown as FabricaGrafico,
        },
      ],
    });
    const f = TestBed.createComponent(ChartComponent);
    f.componentRef.setInput('config', config);
    f.componentRef.setInput('altura', altura);
    f.componentRef.setInput('descripcion', 'Gráfico de prueba');
    f.detectChanges();
    TestBed.tick();
    f.detectChanges();
    return { f, el: f.nativeElement as HTMLElement };
  }

  it('crea el gráfico una sola vez y fija la altura antes de crearlo', () => {
    const { el } = montar();
    expect(h.instancias).toHaveLength(1);
    expect(el.querySelector<HTMLElement>('.chart')!.style.height).toBe('300px');
    expect(el.querySelector('canvas')!.getAttribute('aria-label')).toBe('Gráfico de prueba');
  });

  it('al cambiar la configuración destruye el gráfico anterior y crea el nuevo', () => {
    const { f } = montar(cfg('a'));
    f.componentRef.setInput('config', cfg('b'));
    f.detectChanges();
    TestBed.tick();
    expect(h.instancias).toHaveLength(2);
    expect(h.instancias[0].destroy).toHaveBeenCalledTimes(1);
    expect(h.instancias[1].destroy).not.toHaveBeenCalled();
  });

  it('al destruir el componente destruye el gráfico y cancela lo pendiente', () => {
    const { f } = montar();
    f.destroy();
    expect(h.instancias[0].destroy).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(5000); // no debe quedar nada programado que toque un gráfico muerto
    expect(h.instancias[0].resize).not.toHaveBeenCalled();
    expect(h.instancias).toHaveLength(1);
  });

  it('si crear el gráfico falla, lo reintenta y termina dibujándolo', () => {
    h.estado.fallar = 1;
    const { f, el } = montar();
    expect(h.instancias).toHaveLength(0);
    vi.advanceTimersByTime(100);
    f.detectChanges();
    expect(h.instancias).toHaveLength(1);
    expect(consola[0]).toHaveBeenCalled(); // el fallo queda registrado en la consola
    expect(el.querySelector('.fallo')).toBeNull();
  });

  it('si falla 3 veces, avisa en pantalla en lugar de dejar un hueco vacío', () => {
    h.estado.fallar = 3;
    const { f, el } = montar();
    vi.advanceTimersByTime(100 + 200);
    f.detectChanges();
    expect(h.instancias).toHaveLength(0);
    expect(el.querySelector('.fallo')?.textContent).toContain('No se pudo dibujar este gráfico');
    expect(el.querySelector('.fallo')?.getAttribute('role')).toBe('alert');
  });

  it('si nace sin tamaño, lo vuelve a medir y queda reparado', () => {
    h.estado.ancho = 0;
    montar();
    const g = h.instancias[0];
    g.resize.mockImplementation(() => {
      g.width = 400;
      g.height = 300;
    });
    vi.advanceTimersByTime(120);
    expect(g.resize).toHaveBeenCalled();
    expect(g.destroy).not.toHaveBeenCalled(); // bastó con medir de nuevo
    expect(h.instancias).toHaveLength(1);
  });

  it('si sigue sin tamaño tras medir de nuevo, lo recrea', () => {
    h.estado.ancho = 0;
    montar();
    vi.advanceTimersByTime(120);
    expect(h.instancias[0].destroy).toHaveBeenCalledTimes(1);
    h.estado.ancho = 400; // ahora el contenedor ya tiene medida
    vi.advanceTimersByTime(100);
    expect(h.instancias).toHaveLength(2);
    expect(h.instancias[1].width).toBe(400);
    vi.advanceTimersByTime(120);
    expect(h.instancias).toHaveLength(2); // ya está bien: no se vuelve a crear
  });

  it('si el lienzo tiene algo dibujado, no lo toca', () => {
    montar();
    vi.advanceTimersByTime(5000);
    expect(h.instancias).toHaveLength(1);
    expect(h.instancias[0].destroy).not.toHaveBeenCalled();
    expect(consola[1]).not.toHaveBeenCalled(); // ni avisos en la consola
  });

  it('si tras la animación el lienzo está vacío, recrea el gráfico sin animación', () => {
    montar();
    lienzo.vacio = true;
    vi.advanceTimersByTime(999);
    expect(h.instancias).toHaveLength(1); // no se comprueba antes de que termine la animación
    vi.advanceTimersByTime(1);
    expect(h.instancias[0].destroy).toHaveBeenCalledTimes(1);
    lienzo.vacio = false; // la recreación sí queda dibujada
    vi.advanceTimersByTime(100);
    expect(h.instancias).toHaveLength(2);
    expect((h.instancias[1].cfg as { options: { animation: boolean } }).options.animation).toBe(
      false,
    );
    vi.advanceTimersByTime(5000);
    expect(h.instancias).toHaveLength(2); // ya está bien: no se vuelve a crear
    expect(consola[1]).toHaveBeenCalled(); // la reparación quedó registrada
  });

  it('si el lienzo no consigue dibujarse nunca, tras 3 intentos avisa en pantalla', () => {
    lienzo.vacio = true;
    const { f, el } = montar();
    vi.advanceTimersByTime(10_000);
    f.detectChanges();
    expect(h.instancias).toHaveLength(3); // el original y dos recreaciones
    expect(el.querySelector('.fallo')?.textContent).toContain('No se pudo dibujar este gráfico');
  });

  it('al volver a ver la pestaña repara un lienzo vacío, pero no mientras está oculta', () => {
    montar();
    const g = h.instancias[0];
    const visibilidad = vi.spyOn(document, 'visibilityState', 'get');
    lienzo.vacio = true;

    visibilidad.mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    expect(g.resize).not.toHaveBeenCalled();

    visibilidad.mockReturnValue('visible');
    document.dispatchEvent(new Event('visibilitychange'));
    expect(g.resize).toHaveBeenCalled();
    expect(g.destroy).toHaveBeenCalledTimes(1); // vacío → se recrea
    lienzo.vacio = false;
    vi.advanceTimersByTime(100);
    expect(h.instancias).toHaveLength(2);
  });

  it('al volver a ver la pestaña, si el lienzo está bien, no recrea nada', () => {
    montar();
    document.dispatchEvent(new Event('visibilitychange'));
    expect(h.instancias).toHaveLength(1);
    expect(h.instancias[0].destroy).not.toHaveBeenCalled();
  });

  it('repara cuando la página vuelve de la caché del navegador, y solo entonces', () => {
    montar();
    const g = h.instancias[0];
    lienzo.vacio = true;
    window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: false }));
    expect(g.destroy).not.toHaveBeenCalled();
    window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }));
    expect(g.destroy).toHaveBeenCalledTimes(1);
  });

  it('si el navegador pierde y recupera la memoria del lienzo, lo repara', () => {
    const { el } = montar();
    lienzo.vacio = true;
    el.querySelector('canvas')!.dispatchEvent(new Event('contextrestored'));
    expect(h.instancias[0].destroy).toHaveBeenCalledTimes(1);
    lienzo.vacio = false;
    vi.advanceTimersByTime(100);
    expect(h.instancias).toHaveLength(2);
  });

  it('al destruirse deja de escuchar la pestaña y la página', () => {
    const { f } = montar();
    const g = h.instancias[0];
    f.destroy();
    lienzo.vacio = true;
    document.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }));
    expect(g.resize).not.toHaveBeenCalled();
    expect(h.instancias).toHaveLength(1);
  });
});
