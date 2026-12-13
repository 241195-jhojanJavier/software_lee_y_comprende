import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { API_BASE_URL } from '../services/core/api.config';
import { SesionService } from '../services/core/sesion.service';

/** Adjunta el token JWT solo a las peticiones dirigidas a nuestra API. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(SesionService).token();
  const esApiPropia = req.url.startsWith(inject(API_BASE_URL));
  if (!token || !esApiPropia) {
    return next(req);
  }
  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
};
