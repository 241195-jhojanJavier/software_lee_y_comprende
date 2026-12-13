import { Injectable, inject, signal } from '@angular/core';
import { NotificacionService } from './notificacion.service';

@Injectable({ providedIn: 'root' })
export class ConexionService {
  private readonly notificaciones = inject(NotificacionService);
  private readonly simulado = signal(false);

  readonly modoSimulado = this.simulado.asReadonly();

  activarModoSimulado(): void {
    if (this.simulado()) {
      return;
    }
    this.simulado.set(true);
    this.notificaciones.mostrar(
      'info',
      'Servidor no disponible: trabajando en modo demostración con datos simulados.',
    );
  }
}
