import { Routes } from '@angular/router';
import { rolGuard } from './facades/guards/rol.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  {
    path: 'login',
    title: 'Ingreso · Lee y Comprende',
    loadComponent: () => import('./views/login/login.view').then((m) => m.LoginView),
  },
  {
    path: 'estudiante',
    canActivate: [rolGuard('ESTUDIANTE')],
    children: [
      {
        path: '',
        title: 'Mis lecturas · Lee y Comprende',
        loadComponent: () =>
          import('./views/estudiante-menu/estudiante-menu.view').then((m) => m.EstudianteMenuView),
      },
      {
        path: 'lectura/:id',
        title: 'Lectura · Lee y Comprende',
        loadComponent: () =>
          import('./views/lectura-evaluacion/lectura-evaluacion.view').then(
            (m) => m.LecturaEvaluacionView,
          ),
      },
      {
        path: 'resultados/:id',
        title: 'Resultados · Lee y Comprende',
        loadComponent: () =>
          import('./views/resultados/resultados.view').then((m) => m.ResultadosView),
      },
    ],
  },
  {
    path: 'docente',
    title: 'Panel docente · Lee y Comprende',
    // El superadministrador también puede entrar al panel docente.
    canActivate: [rolGuard('DOCENTE', 'ADMINISTRADOR')],
    loadComponent: () =>
      import('./views/docente-reportes/docente-reportes.view').then((m) => m.DocenteReportesView),
  },
  {
    path: 'admin',
    title: 'Superadministrador · Lee y Comprende',
    canActivate: [rolGuard('ADMINISTRADOR')],
    loadComponent: () => import('./views/admin/admin.view').then((m) => m.AdminView),
  },
  { path: '**', redirectTo: 'login' },
];
