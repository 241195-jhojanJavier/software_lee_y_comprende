import { Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder } from '@angular/forms';
import { NavegadorService } from '../services/core/navegador.service';
import { SesionService } from '../services/core/sesion.service';
import { NotificacionService } from '../services/core/notificacion.service';
import { GRADOS, Grado, TipoPregunta } from '../services/models/dominio.model';
import { DificultadBd, RegistroSeguimiento, ReporteResumen } from '../services/models/evaluacion.model';
import { PdfExportService } from '../services/pdf-export.service';
import { ReporteService } from '../services/reporte.service';
import {
  DificultadPredominante,
  ETIQUETA_PREDOMINANTE,
  dificultadDelGrupo,
  dificultadPredominante,
  mensajeDeError,
  porcentajeAcierto,
} from './utils/reglas.utils';

export interface FilaSeguimiento {
  estudianteId: number;
  nombre: string;
  grado: Grado;
  lecturas: number;
  promedio: number;
  literal: number | null;
  inferencial: number | null;
  critica: number | null;
  pendientes: number;
  predominante: DificultadPredominante;
  /** Promedio de lectura correcta en voz alta (%), null si nunca leyó en voz alta. */
  lecturaOral: number | null;
  intentosOrales: number;
}

const COLUMNAS_PDF = [
  'Estudiante',
  'Grado',
  'Lecturas',
  'Promedio',
  'Literal %',
  'Inferencial %',
  'Crítico %',
  'Lectura oral %',
  'Dificultad predominante',
];

function porcentajeDe(registro: RegistroSeguimiento, tipo: TipoPregunta): number | null {
  const nivel = registro.desglose.find((d) => d.tipo === tipo);
  return nivel ? porcentajeAcierto(nivel) : null;
}

export function aFila(registro: RegistroSeguimiento): FilaSeguimiento {
  return {
    estudianteId: registro.estudianteId,
    nombre: registro.estudianteNombre,
    grado: registro.grado,
    lecturas: registro.lecturasCompletadas,
    promedio: registro.promedio,
    literal: porcentajeDe(registro, 'LITERAL'),
    inferencial: porcentajeDe(registro, 'INFERENCIAL'),
    critica: porcentajeDe(registro, 'CRITICA'),
    pendientes: registro.desglose.reduce((s, d) => s + d.pendientes, 0),
    predominante: dificultadPredominante(registro.desglose),
    lecturaOral: registro.precisionOral ?? null,
    intentosOrales: registro.lecturasOrales ?? 0,
  };
}

export const ETIQUETA_DIFICULTAD_BD: Readonly<Record<DificultadBd, string>> = {
  BAJA: 'Básica',
  MEDIA: 'Intermedia',
  ALTA: 'Avanzada',
};

function texto(valor: number | null): string {
  return valor === null ? '—' : `${valor}%`;
}

@Injectable()
export class SeguimientoFacade {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly reporteService = inject(ReporteService);
  private readonly pdf = inject(PdfExportService);
  private readonly navegador = inject(NavegadorService);
  private readonly notificaciones = inject(NotificacionService);
  private readonly sesion = inject(SesionService);

  readonly grados = GRADOS;
  readonly etiquetaPredominante = ETIQUETA_PREDOMINANTE;
  readonly opcionesPredominante: DificultadPredominante[] = [
    'LITERAL',
    'INFERENCIAL',
    'CRITICA',
    'NINGUNA',
    'SIN_DATOS',
  ];

  readonly registros = signal<RegistroSeguimiento[]>([]);
  /** Resumen calculado en el servidor con Criteria JPA (GET /api/reportes). */
  readonly reporte = signal<ReporteResumen | null>(null);
  readonly etiquetaDificultadBd = ETIQUETA_DIFICULTAD_BD;
  readonly dificultadesBd: DificultadBd[] = ['BAJA', 'MEDIA', 'ALTA'];
  readonly exportando = signal(false);

  readonly filtrosForm = this.fb.group({
    busqueda: [''],
    grado: [0 as Grado | 0],
    predominante: ['' as DificultadPredominante | ''],
  });
  private readonly filtros = toSignal(this.filtrosForm.valueChanges, {
    initialValue: this.filtrosForm.getRawValue(),
  });

  readonly filas = computed(() => {
    const { busqueda = '', grado = 0, predominante = '' } = this.filtros();
    const buscado = busqueda.trim().toLowerCase();
    return this.registros()
      .map(aFila)
      .filter(
        (f) =>
          (!buscado || f.nombre.toLowerCase().includes(buscado)) &&
          (grado === 0 || f.grado === grado) &&
          (!predominante || f.predominante === predominante),
      );
  });

  readonly resumen = computed(() => {
    const filas = this.filas();
    const conLecturas = filas.filter((f) => f.lecturas > 0);
    const promedio = conLecturas.length
      ? conLecturas.reduce((s, f) => s + f.promedio, 0) / conLecturas.length
      : 0;
    const orales = filas.map((f) => f.lecturaOral).filter((v): v is number => v !== null);
    return {
      estudiantes: filas.length,
      promedio: Math.round(promedio * 10) / 10,
      lecturaOral: orales.length ? Math.round((orales.reduce((s, v) => s + v, 0) / orales.length) * 10) / 10 : null,
      predominante: dificultadDelGrupo(filas.map((f) => f.predominante)),
    };
  });

  constructor() {
    // Un docente solo ve el grado a su cargo: el filtro queda fijo en ese grado.
    const gradoACargo = this.sesion.sesion()?.rol === 'DOCENTE' ? this.sesion.sesion()?.grado : undefined;
    if (gradoACargo) {
      this.filtrosForm.controls.grado.setValue(gradoACargo, { emitEvent: false });
      this.filtrosForm.controls.grado.disable({ emitEvent: false });
    }
    // Cada cambio de grado vuelve a consultar el reporte filtrado en el servidor.
    this.filtrosForm.controls.grado.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((grado) => this.cargarReporte(grado));
  }

  cargar(): void {
    this.reporteService.seguimiento().subscribe({
      next: (lista) => this.registros.set(lista),
      error: (e: unknown) => this.notificaciones.error(mensajeDeError(e)),
    });
    this.cargarReporte(this.filtrosForm.controls.grado.value);
  }

  /** grado 0 = todos: el filtro no se envía y el backend no agrega ese predicado. */
  cargarReporte(grado: Grado | 0): void {
    this.reporteService.resumen({ grado: grado || undefined }).subscribe({
      next: (reporte) => this.reporte.set(reporte),
      error: (e: unknown) => this.notificaciones.error(mensajeDeError(e)),
    });
  }

  limpiarFiltros(): void {
    this.filtrosForm.reset();
  }

  imprimir(): void {
    this.navegador.imprimir();
  }

  async exportarPdf(): Promise<void> {
    this.exportando.set(true);
    try {
      await this.pdf.exportarTabla({
        titulo: 'I.E. Micaela Bastidas Puyucahua — Lee y Comprende',
        subtitulo: this.subtituloReporte(),
        columnas: COLUMNAS_PDF,
        filas: this.filas().map((f) => this.filaPdf(f)),
        archivo: 'seguimiento-lectura.pdf',
      });
      this.notificaciones.exito('Reporte PDF generado.');
    } catch {
      this.notificaciones.error('No se pudo generar el PDF.');
    } finally {
      this.exportando.set(false);
    }
  }

  private subtituloReporte(): string {
    const r = this.resumen();
    const fecha = new Date().toLocaleDateString('es-PE');
    return `Reporte de seguimiento · ${fecha} · ${r.estudiantes} estudiantes · Promedio ${r.promedio} · Lectura oral ${texto(r.lecturaOral)} · Dificultad predominante del grupo: ${ETIQUETA_PREDOMINANTE[r.predominante]}`;
  }

  private filaPdf(f: FilaSeguimiento): (string | number)[] {
    return [
      f.nombre,
      `${f.grado}.º`,
      f.lecturas,
      f.promedio,
      texto(f.literal),
      texto(f.inferencial),
      texto(f.critica),
      texto(f.lecturaOral),
      ETIQUETA_PREDOMINANTE[f.predominante],
    ];
  }
}
