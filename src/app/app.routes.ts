import { Routes } from '@angular/router';

const TITULO = 'Rating Experto';

export const routes: Routes = [
  {
    path: '',
    title: `Panorama · ${TITULO}`,
    loadComponent: () => import('./pages/panorama/panorama').then((m) => m.Panorama),
  },
  {
    path: 'empresas',
    title: `Empresas · ${TITULO}`,
    loadComponent: () => import('./pages/empresas/empresas').then((m) => m.Empresas),
  },
  {
    path: 'empresas/:nit',
    title: `Detalle de empresa · ${TITULO}`,
    loadComponent: () => import('./pages/detalle/detalle').then((m) => m.Detalle),
  },
  {
    path: 'metodologias',
    title: `Metodologías · ${TITULO}`,
    loadComponent: () => import('./pages/metodologias/metodologias').then((m) => m.Metodologias),
  },
  {
    path: 'comparar',
    title: `Comparar empresas · ${TITULO}`,
    loadComponent: () => import('./pages/comparar/comparar').then((m) => m.Comparar),
  },
  {
    path: '**',
    title: `No encontrado · ${TITULO}`,
    loadComponent: () => import('./pages/no-encontrado/no-encontrado').then((m) => m.NoEncontrado),
  },
];
