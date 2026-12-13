import { Injectable, inject, signal } from '@angular/core';
import { FormControl, NonNullableFormBuilder, Validators } from '@angular/forms';
import { NotificacionService } from '../services/core/notificacion.service';
import { EvaluacionService } from '../services/evaluacion.service';
import { PuntajeCritico, RespuestaCriticaPendiente } from '../services/models/evaluacion.model';
import { mensajeDeError } from './utils/reglas.utils';

export const OPCIONES_PUNTAJE: readonly { valor: PuntajeCritico; etiqueta: string }[] = [
  { valor: 1, etiqueta: 'Logrado' },
  { valor: 0.5, etiqueta: 'En proceso' },
  { valor: 0, etiqueta: 'No logrado' },
];

@Injectable()
export class RevisionCriticaFacade {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly evaluacionService = inject(EvaluacionService);
  private readonly notificaciones = inject(NotificacionService);

  readonly opcionesPuntaje = OPCIONES_PUNTAJE;
  readonly pendientes = signal<RespuestaCriticaPendiente[]>([]);
  readonly comentarios = this.fb.record<string>({});

  cargar(): void {
    this.evaluacionService.criticasPendientes().subscribe({
      next: (lista) => {
        lista.forEach((r) =>
          this.comentarios.setControl(String(r.id), this.fb.control('', Validators.maxLength(300))),
        );
        this.pendientes.set(lista);
      },
      error: (e: unknown) => this.notificaciones.error(mensajeDeError(e)),
    });
  }

  comentario(id: number): FormControl<string> {
    return this.comentarios.controls[String(id)];
  }

  calificar(respuesta: RespuestaCriticaPendiente, puntaje: PuntajeCritico): void {
    const comentario = this.comentarios.get(String(respuesta.id))?.value ?? '';
    this.evaluacionService.revisarCritica(respuesta.id, { puntaje, comentario }).subscribe({
      next: () => {
        this.pendientes.update((lista) => lista.filter((r) => r.id !== respuesta.id));
        this.comentarios.removeControl(String(respuesta.id));
        this.notificaciones.exito(`Respuesta de ${respuesta.estudianteNombre} calificada.`);
      },
      error: (e: unknown) => this.notificaciones.error(mensajeDeError(e)),
    });
  }
}
