import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from './config';
import {
  EmpresaBusqueda,
  FiltroCalificaciones,
  HistorialEmpresa,
  PaginaCalificaciones,
  Resumen,
} from './models';

/** Único punto de contacto con el backend: el resto de la app no conoce URLs ni parámetros. */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_URL);

  resumen(): Observable<Resumen> {
    return this.http.get<Resumen>(`${this.base}/api/resumen`);
  }

  buscar(texto: string, limite = 10): Observable<EmpresaBusqueda[]> {
    const params = new HttpParams().set('q', texto).set('limite', limite);
    return this.http.get<EmpresaBusqueda[]>(`${this.base}/api/empresas`, { params });
  }

  calificaciones(filtro: FiltroCalificaciones = {}): Observable<PaginaCalificaciones> {
    let params = new HttpParams();
    for (const [clave, valor] of Object.entries(filtro)) {
      if (valor !== undefined && valor !== '' && valor !== null) {
        params = params.set(clave, String(valor));
      }
    }
    return this.http.get<PaginaCalificaciones>(`${this.base}/api/calificaciones`, { params });
  }

  historial(nit: string): Observable<HistorialEmpresa> {
    const params = new HttpParams().set('nit', nit);
    return this.http.get<HistorialEmpresa>(`${this.base}/api/rating`, { params });
  }
}
