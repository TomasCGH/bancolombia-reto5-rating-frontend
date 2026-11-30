import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-estado-error',
  template: `
    <div class="error card" role="alert">
      <h2>{{ titulo() }}</h2>
      <p>{{ mensaje() }}</p>
      <button type="button" class="btn btn--primary" (click)="reintentar.emit()">Reintentar</button>
    </div>
  `,
  styles: `
    .error {
      text-align: center;
      padding: 2.5rem 1.5rem;
      max-width: 640px;
      margin: 2rem auto;
    }
    h2 {
      font-size: 1.35rem;
      margin-bottom: 0.5rem;
    }
    p {
      color: var(--muted);
      margin: 0 0 1.25rem;
    }
  `,
})
export class EstadoError {
  readonly titulo = input('No pudimos cargar la información');
  readonly mensaje = input(
    'Revisa que el backend esté corriendo (python3 -m web.server --port 8000) y vuelve a intentarlo.',
  );
  readonly reintentar = output<void>();
}
