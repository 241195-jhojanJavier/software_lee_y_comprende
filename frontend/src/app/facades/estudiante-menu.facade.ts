import { Injectable, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder } from '@angular/forms';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { SesionService } from '../services/core/sesion.service';
import { EstudianteService } from '../services/estudiante.service';
import { EvaluacionService } from '../services/evaluacion.service';
import { LecturaService } from '../services/lectura.service';
import {
  AREAS,
  Area,
  DIFICULTADES,
  Dificultad,
  ETIQUETA_DIFICULTAD,
  Estudiante,
  Grado,
  Lectura,
} from '../services/models/dominio.model';
import { Resultado } from '../services/models/evaluacion.model';
import { calcularNivel, mensajeDeError } from './utils/reglas.utils';
import { calcularRetos } from './utils/retos.utils';

@Injectable()
export class EstudianteMenuFacade {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly sesion = inject(SesionService);
  private readonly estudianteService = inject(EstudianteService);
  private readonly lecturaService = inject(LecturaService);
  private readonly evaluacionService = inject(EvaluacionService);
  private readonly router = inject(Router);

  readonly areas = AREAS;
  readonly dificultades = DIFICULTADES;
  readonly etiquetaDificultad = ETIQUETA_DIFICULTAD;

  readonly estudiante = signal<Estudiante | null>(null);
  readonly catalogo = signal<Lectura[]>([]);
  readonly historial = signal<Resultado[]>([]);
  /** El estudiante solo ve las lecturas de su propio grado. */
  readonly grado = computed<Grado | null>(() => this.estudiante()?.grado ?? null);
  readonly error = signal<string | null>(null);

  readonly filtrosForm = this.fb.group({
    busqueda: [''],
    area: ['' as Area | ''],
    dificultad: ['' as Dificultad | ''],
  });
  private readonly filtros = toSignal(this.filtrosForm.valueChanges, {
    initialValue: this.filtrosForm.getRawValue(),
  });

  readonly lecturasDelGrado = computed(() => this.catalogo().filter((l) => l.grado === this.grado()));
  readonly lecturasFiltradas = computed(() => {
    const { busqueda = '', area = '', dificultad = '' } = this.filtros();
    const texto = busqueda.trim().toLowerCase();
    return this.lecturasDelGrado().filter(
      (l) =>
        (!texto || l.titulo.toLowerCase().includes(texto)) &&
        (!area || l.area === area) &&
        (!dificultad || l.dificultad === dificultad),
    );
  });
  readonly completadas = computed(() => new Set(this.historial().map((r) => r.lecturaId)));
  readonly nivel = computed(() => calcularNivel(this.estudiante()?.puntos ?? 0));
  readonly retos = computed(() => calcularRetos(this.historial(), this.lecturasDelGrado()));

  cargar(): void {
    const id = this.sesion.sesion()?.usuarioId ?? 0;
    forkJoin({
      estudiante: this.estudianteService.obtener(id),
      catalogo: this.lecturaService.listar(),
      historial: this.evaluacionService.historial(id),
    }).subscribe({
      next: ({ estudiante, catalogo, historial }) => {
        this.estudiante.set(estudiante);
        this.catalogo.set(catalogo);
        this.historial.set(historial);
      },
      error: (e: unknown) => this.error.set(mensajeDeError(e)),
    });
  }

  limpiarFiltros(): void {
    this.filtrosForm.reset();
  }

  leer(lecturaId: number | null): void {
    if (lecturaId !== null) {
      void this.router.navigate(['/estudiante/lectura', lecturaId]);
    }
  }
}
