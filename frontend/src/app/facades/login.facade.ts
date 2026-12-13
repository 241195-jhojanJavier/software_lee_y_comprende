import { Injectable, inject, signal } from '@angular/core';
import { AbstractControl, NonNullableFormBuilder, ValidationErrors, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { switchMap } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { SesionService } from '../services/core/sesion.service';
import { EstudianteService } from '../services/estudiante.service';
import { Estudiante, GRADOS, Grado, INICIO_POR_ROL, Sesion } from '../services/models/dominio.model';
import { mensajeDeError } from './utils/reglas.utils';

export type ModoIngreso = 'ESTUDIANTE' | 'DOCENTE';

export const MIN_CONTRASENA = 6;

/** Valida que «contrasena» y «confirmar» coincidan. */
export function contrasenasIguales(grupo: AbstractControl): ValidationErrors | null {
  const { contrasena, confirmar } = grupo.value as { contrasena?: string; confirmar?: string };
  return contrasena === confirmar ? null : { noCoinciden: true };
}

@Injectable()
export class LoginFacade {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly auth = inject(AuthService);
  private readonly estudiantes = inject(EstudianteService);
  private readonly sesion = inject(SesionService);
  private readonly router = inject(Router);

  readonly grados = GRADOS;
  readonly minContrasena = MIN_CONTRASENA;
  readonly modo = signal<ModoIngreso>('ESTUDIANTE');
  readonly grado = signal<Grado>(1);
  readonly listaEstudiantes = signal<Estudiante[]>([]);
  readonly seleccionado = signal<Estudiante | null>(null);
  readonly error = signal<string | null>(null);

  readonly estudianteForm = this.fb.group({
    contrasena: ['', Validators.required],
  });

  readonly registroForm = this.fb.group(
    {
      nombres: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(60)]],
      contrasena: ['', [Validators.required, Validators.minLength(MIN_CONTRASENA), Validators.maxLength(72)]],
      confirmar: ['', Validators.required],
    },
    { validators: contrasenasIguales },
  );

  readonly docenteForm = this.fb.group({
    usuario: ['', Validators.required],
    contrasena: ['', Validators.required],
  });
  /** Grado a cargo que elige el docente (null = ninguno; el superadministrador no lo necesita). */
  readonly gradoDocente = signal<Grado | null>(null);

  iniciar(): void {
    this.cargarEstudiantes();
  }

  cambiarModo(modo: ModoIngreso): void {
    this.modo.set(modo);
    this.error.set(null);
  }

  elegirGradoDocente(grado: Grado): void {
    this.gradoDocente.set(this.gradoDocente() === grado ? null : grado);
  }

  seleccionarGrado(grado: Grado): void {
    this.grado.set(grado);
    this.cancelarSeleccion();
    this.cargarEstudiantes();
  }

  seleccionarEstudiante(estudiante: Estudiante): void {
    this.seleccionado.set(estudiante);
    this.estudianteForm.reset();
    this.error.set(null);
  }

  cancelarSeleccion(): void {
    this.seleccionado.set(null);
    this.estudianteForm.reset();
  }

  ingresarEstudiante(): void {
    const estudiante = this.seleccionado();
    if (!estudiante) {
      return;
    }
    if (this.estudianteForm.invalid) {
      this.estudianteForm.markAllAsTouched();
      return;
    }
    const { contrasena } = this.estudianteForm.getRawValue();
    this.auth.loginEstudiante({ estudianteId: estudiante.id, contrasena }).subscribe({
      next: (sesion) => this.abrirSesion(sesion),
      error: (e: unknown) => {
        this.estudianteForm.reset();
        this.error.set(mensajeDeError(e));
      },
    });
  }

  registrarEstudiante(): void {
    if (this.registroForm.invalid) {
      this.registroForm.markAllAsTouched();
      return;
    }
    const { nombres, contrasena } = this.registroForm.getRawValue();
    this.estudiantes
      .registrar({ nombres, grado: this.grado(), contrasena })
      .pipe(switchMap((nuevo) => this.auth.loginEstudiante({ estudianteId: nuevo.id, contrasena })))
      .subscribe({
        next: (sesion) => this.abrirSesion(sesion),
        error: (e: unknown) => this.error.set(mensajeDeError(e)),
      });
  }

  ingresarDocente(): void {
    if (this.docenteForm.invalid) {
      this.docenteForm.markAllAsTouched();
      return;
    }
    const grado = this.gradoDocente();
    this.auth.loginDocente({ ...this.docenteForm.getRawValue(), ...(grado ? { grado } : {}) }).subscribe({
      next: (sesion) => this.abrirSesion(sesion),
      error: (e: unknown) => this.error.set(mensajeDeError(e)),
    });
  }

  private cargarEstudiantes(): void {
    this.estudiantes.listarPorGrado(this.grado()).subscribe({
      next: (lista) => this.listaEstudiantes.set(lista),
      error: (e: unknown) => this.error.set(mensajeDeError(e)),
    });
  }

  private abrirSesion(sesion: Sesion): void {
    this.error.set(null);
    this.sesion.iniciar(sesion);
    void this.router.navigate([INICIO_POR_ROL[sesion.rol]]);
  }
}
