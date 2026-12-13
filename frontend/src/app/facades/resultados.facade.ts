import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { EvaluacionService } from '../services/evaluacion.service';
import { ETIQUETA_TIPO } from '../services/models/dominio.model';
import { Resultado } from '../services/models/evaluacion.model';
import { calificativo, mensajeDeError, porcentajeAcierto } from './utils/reglas.utils';

@Injectable()
export class ResultadosFacade {
  private readonly evaluacionService = inject(EvaluacionService);
  private readonly router = inject(Router);

  readonly resultado = signal<Resultado | null>(null);
  readonly error = signal<string | null>(null);

  readonly calificativo = computed(() => {
    const r = this.resultado();
    return r ? calificativo(r.nota) : null;
  });

  readonly niveles = computed(() =>
    (this.resultado()?.desglose ?? []).map((d) => ({
      ...d,
      etiqueta: ETIQUETA_TIPO[d.tipo],
      porcentaje: porcentajeAcierto(d),
    })),
  );

  readonly tienePendientes = computed(() => this.niveles().some((n) => n.pendientes > 0));

  cargar(id: number): void {
    this.evaluacionService.obtenerResultado(id).subscribe({
      next: (r) => this.resultado.set(r),
      error: (e: unknown) => this.error.set(mensajeDeError(e)),
    });
  }

  volverAlMenu(): void {
    void this.router.navigate(['/estudiante']);
  }

  repetir(): void {
    const r = this.resultado();
    if (r) {
      void this.router.navigate(['/estudiante/lectura', r.lecturaId]);
    }
  }
}
