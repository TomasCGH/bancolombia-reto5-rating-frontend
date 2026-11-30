import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-no-encontrado',
  imports: [RouterLink],
  template: `
    <section class="container vacio">
      <p class="eyebrow">Error 404</p>
      <h1>No encontramos esa página</h1>
      <p class="lead">La dirección no existe o cambió de lugar.</p>
      <a class="btn btn--primary" routerLink="/">Volver al panorama</a>
    </section>
  `,
  styles: `
    .vacio {
      padding-block: 5rem;
      display: grid;
      gap: 1rem;
      justify-items: start;
    }
  `,
})
export class NoEncontrado {}
