import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { ConexionService } from '../services/core/conexion.service';
import { NotificacionService } from '../services/core/notificacion.service';
import { SesionService } from '../services/core/sesion.service';

const MENSAJES_POR_ESTADO: Readonly<Record<number, string>> = {
  400: 'Los datos enviados no son válidos.',
  403: 'No tienes permisos para realizar esta acción.',
  404: 'El recurso solicitado no existe.',
  409: 'La operación entra en conflicto con datos existentes.',
};

export function mensajeHttp(error: HttpErrorResponse): string {
  const cuerpo: unknown = error.error;
  if (typeof cuerpo === 'object' && cuerpo !== null && 'message' in cuerpo) {
    return String(cuerpo.message);
  }
  if (error.status >= 500) {
    return 'El servidor presentó un problema. Intenta nuevamente en unos minutos.';
  }
  return MENSAJES_POR_ESTADO[error.status] ?? 'Ocurrió un error inesperado.';
}

/** Manejo centralizado de errores HTTP. */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const conexion = inject(ConexionService);
  const notificaciones = inject(NotificacionService);
  const sesion = inject(SesionService);
  const router = inject(Router);

  return next(req).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse)) {
        return throwError(() => error);
      }
      if (error.status === 0) {
        conexion.activarModoSimulado();
      } else if (error.status === 401) {
        sesion.cerrar();
        notificaciones.error('Tu sesión expiró. Vuelve a ingresar.');
        void router.navigate(['/login']);
      } else {
        notificaciones.error(mensajeHttp(error));
      }
      return throwError(() => error);
    }),
  );
};
