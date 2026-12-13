import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { ConexionService } from '../services/core/conexion.service';
import { LoadingService } from '../services/core/loading.service';
import { NotificacionService } from '../services/core/notificacion.service';
import { SesionService } from '../services/core/sesion.service';

@Injectable({ providedIn: 'root' })
export class ShellFacade {
  private readonly sesionService = inject(SesionService);
  private readonly notificacionService = inject(NotificacionService);
  private readonly router = inject(Router);

  readonly sesion = this.sesionService.sesion;
  readonly cargando = inject(LoadingService).cargando;
  readonly modoSimulado = inject(ConexionService).modoSimulado;
  readonly notificaciones = this.notificacionService.notificaciones;

  cerrarNotificacion(id: number): void {
    this.notificacionService.cerrar(id);
  }

  cerrarSesion(): void {
    this.sesionService.cerrar();
    void this.router.navigate(['/login']);
  }
}
