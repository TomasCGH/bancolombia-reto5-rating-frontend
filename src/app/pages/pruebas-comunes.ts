import { Component, input } from '@angular/core';

/** Sustituto de <app-chart> en las pruebas: jsdom no tiene canvas, y aquí no se prueba Chart.js. */
@Component({ selector: 'app-chart', template: '' })
export class ChartFalso {
  readonly config = input<unknown>();
  readonly altura = input<number>();
  readonly descripcion = input<string>();
}
