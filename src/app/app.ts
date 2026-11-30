import { Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  NavigationCancel,
  NavigationEnd,
  NavigationError,
  NavigationStart,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { CargaService } from './core/carga';
import { BarraCarga } from './shared/barra-carga';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, BarraCarga],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected readonly repoBackend = 'https://github.com/TomasCGH/bancolombia-reto5-rating-experto';
  protected readonly repoFrontend = 'https://github.com/TomasCGH/bancolombia-reto5-rating-frontend';
  protected readonly anio = new Date().getFullYear();

  constructor() {
    // La barra de colores también se muestra mientras se descarga la pantalla siguiente (carga perezosa).
    const carga = inject(CargaService);
    inject(Router)
      .events.pipe(takeUntilDestroyed(inject(DestroyRef)))
      .subscribe((e) => {
        if (e instanceof NavigationStart) carga.inicio();
        else if (
          e instanceof NavigationEnd ||
          e instanceof NavigationCancel ||
          e instanceof NavigationError
        )
          carga.fin();
      });
  }
}
