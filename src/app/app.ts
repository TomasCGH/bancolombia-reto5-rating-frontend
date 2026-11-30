import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected readonly repoBackend = 'https://github.com/TomasCGH/bancolombia-reto5-rating-experto';
  protected readonly repoFrontend = 'https://github.com/TomasCGH/bancolombia-reto5-rating-frontend';
  protected readonly anio = new Date().getFullYear();
}
