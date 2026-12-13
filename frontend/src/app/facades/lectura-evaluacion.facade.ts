import { Injectable, computed, inject, signal } from '@angular/core';
import { FormControl, NonNullableFormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { SesionService } from '../services/core/sesion.service';
import { EstudianteService } from '../services/estudiante.service';
import { EvaluacionService } from '../services/evaluacion.service';
import { LecturaService } from '../services/lectura.service';
import { ETIQUETA_DIFICULTAD, ETIQUETA_TIPO, Lectura, Pregunta } from '../services/models/dominio.model';
import { RespuestaPregunta } from '../services/models/evaluacion.model';
import { mensajeDeError } from './utils/reglas.utils';

export const MINIMO_CARACTERES_CRITICA = 20;

@Injectable()
export class LecturaEvaluacionFacade {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly lecturaService = inject(LecturaService);
  private readonly evaluacionService = inject(EvaluacionService);
  private readonly estudianteService = inject(EstudianteService);
  private readonly sesion = inject(SesionService);
  private readonly router = inject(Router);

  readonly etiquetaTipo = ETIQUETA_TIPO;
  readonly etiquetaDificultad = ETIQUETA_DIFICULTAD;
  readonly minimoCritica = MINIMO_CARACTERES_CRITICA;

  readonly lectura = signal<Lectura | null>(null);
  readonly enviando = signal(false);
  readonly error = signal<string | null>(null);
  readonly form = this.fb.record<string>({});

  readonly preguntasObjetivas = computed(
    () => this.lectura()?.preguntas.filter((p) => p.tipo !== 'CRITICA') ?? [],
  );
  readonly preguntasCriticas = computed(
    () => this.lectura()?.preguntas.filter((p) => p.tipo === 'CRITICA') ?? [],
  );

  cargar(id: number): void {
    forkJoin({
      lectura: this.lecturaService.obtener(id),
      estudiante: this.estudianteService.obtener(this.sesion.sesion()?.usuarioId ?? 0),
    }).subscribe({
      next: ({ lectura, estudiante }) => {
        if (lectura.grado !== estudiante.grado) {
          this.lectura.set(null);
          this.error.set('Esta lectura no corresponde a tu grado.');
          return;
        }
        this.prepararFormulario(lectura);
      },
      error: (e: unknown) => this.error.set(mensajeDeError(e)),
    });
  }

  clave(pregunta: Pregunta): string {
    return `p${pregunta.id}`;
  }

  invalida(pregunta: Pregunta): boolean {
    const control = this.form.get(this.clave(pregunta));
    return !!control && control.invalid && control.touched;
  }

  enviar(): void {
    const lectura = this.lectura();
    if (!lectura || this.enviando()) {
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Responde todas las preguntas antes de enviar.');
      return;
    }
    this.enviando.set(true);
    this.error.set(null);
    this.evaluacionService
      .enviar({
        lecturaId: lectura.id,
        estudianteId: this.sesion.sesion()?.usuarioId ?? 0,
        respuestas: lectura.preguntas.map((p) => this.respuesta(p)),
      })
      .subscribe({
        next: (resultado) => void this.router.navigate(['/estudiante/resultados', resultado.id]),
        error: (e: unknown) => {
          this.enviando.set(false);
          this.error.set(mensajeDeError(e));
        },
      });
  }

  volver(): void {
    void this.router.navigate(['/estudiante']);
  }

  private prepararFormulario(lectura: Lectura): void {
    Object.keys(this.form.controls).forEach((clave) => this.form.removeControl(clave));
    lectura.preguntas.forEach((p) => this.form.addControl(this.clave(p), this.crearControl(p)));
    this.lectura.set(lectura);
  }

  private crearControl(pregunta: Pregunta): FormControl<string> {
    const validadores =
      pregunta.tipo === 'CRITICA'
        ? [Validators.required, Validators.minLength(MINIMO_CARACTERES_CRITICA)]
        : [Validators.required];
    return this.fb.control('', validadores);
  }

  private respuesta(pregunta: Pregunta): RespuestaPregunta {
    const valor = this.form.get(this.clave(pregunta))?.value ?? '';
    return pregunta.tipo === 'CRITICA'
      ? { preguntaId: pregunta.id, opcion: null, texto: valor.trim() }
      : { preguntaId: pregunta.id, opcion: Number(valor), texto: null };
  }
}
