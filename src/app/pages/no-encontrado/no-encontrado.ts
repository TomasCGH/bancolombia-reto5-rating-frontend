import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Franjas } from '../../shared/franjas';

@Component({
  selector: 'app-no-encontrado',
  imports: [RouterLink, Franjas],
  template: `
    <section class="container vacio">
      <div class="vacio__texto">
        <p class="eyebrow">Error 404</p>
        <h1>No encontramos esa página</h1>
        <p class="lead">La dirección no existe o cambió de lugar.</p>
        <a class="btn btn--primary" routerLink="/">Volver al inicio</a>
      </div>
      <app-franjas class="vacio__franjas" [pequena]="true" />
    </section>
  `,
  styles: `
    .vacio {
      padding-block: 4rem;
      display: grid;
      grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
      gap: 2rem;
      align-items: center;
    }
    .vacio__texto {
      display: grid;
      gap: 1rem;
      justify-items: start;
    }
    @media (max-width: 760px) {
      .vacio {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  `,
})
export class NoEncontrado {}
