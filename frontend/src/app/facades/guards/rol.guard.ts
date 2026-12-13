import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SesionService } from '../../services/core/sesion.service';
import { Rol } from '../../services/models/dominio.model';

/** Permite el acceso solo a usuarios autenticados con alguno de los roles indicados. */
export function rolGuard(...roles: Rol[]): CanActivateFn {
  return () => {
    const rol = inject(SesionService).rol();
    return rol !== null && roles.includes(rol) ? true : inject(Router).createUrlTree(['/login']);
  };
}
