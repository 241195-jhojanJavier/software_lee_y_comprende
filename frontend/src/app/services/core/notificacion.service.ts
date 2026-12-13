import { Injectable, signal } from '@angular/core';

export type TipoNotificacion = 'exito' | 'error' | 'info';

export interface Notificacion {
  id: number;
  tipo: TipoNotificacion;
  mensaje: string;
}

const DURACION_MS = 5000;

@Injectable({ providedIn: 'root' })
export class NotificacionService {
  private readonly lista = signal<Notificacion[]>([]);
  private secuencia = 0;

  readonly notificaciones = this.lista.asReadonly();

  mostrar(tipo: TipoNotificacion, mensaje: string): void {
    this.secuencia += 1;
    const id = this.secuencia;
    this.lista.update((actual) => [...actual, { id, tipo, mensaje }]);
    setTimeout(() => this.cerrar(id), DURACION_MS);
  }

  exito(mensaje: string): void {
    this.mostrar('exito', mensaje);
  }

  error(mensaje: string): void {
    this.mostrar('error', mensaje);
  }

  cerrar(id: number): void {
    this.lista.update((actual) => actual.filter((n) => n.id !== id));
  }
}
