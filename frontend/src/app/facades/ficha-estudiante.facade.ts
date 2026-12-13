import { Injectable, computed, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { NotificacionService } from '../services/core/notificacion.service';
import { EstudianteService } from '../services/estudiante.service';
import { EvaluacionService } from '../services/evaluacion.service';
import { LecturaOralService } from '../services/lectura-oral.service';
import { ETIQUETA_TIPO, Estudiante, TIPOS_PREGUNTA, TipoPregunta } from '../services/models/dominio.model';
import { DesgloseNivel, Resultado, ResultadoLecturaOral } from '../services/models/evaluacion.model';
import { PdfExportService } from '../services/pdf-export.service';
import { FilaSeguimiento } from './seguimiento.facade';
import { ETIQUETA_FLUIDEZ, NivelFluidez, nivelFluidez } from './utils/lectura-oral.utils';
import {
  Calificativo,
  ETIQUETA_PREDOMINANTE,
  UMBRAL_DOMINIO,
  calcularNivel,
  calificativo,
  dificultadPredominante,
  mensajeDeError,
  porcentajeAcierto,
} from './utils/reglas.utils';

export type EstadoNivel = 'LOGRADO' | 'PROCESO' | 'INICIO' | 'SIN_DATOS';

export const ETIQUETA_ESTADO: Readonly<Record<EstadoNivel, string>> = {
  LOGRADO: 'Logrado',
  PROCESO: 'En proceso',
  INICIO: 'En inicio',
  SIN_DATOS: 'Sin datos',
};

export interface NivelFicha {
  tipo: TipoPregunta;
  etiqueta: string;
  correctas: number;
  evaluadas: number;
  pendientes: number;
  porcentaje: number | null;
  estado: EstadoNivel;
}

export interface EvaluacionFicha {
  id: number;
  fecha: string;
  lectura: string;
  nota: number;
  calificativo: Calificativo;
  literal: number | null;
  inferencial: number | null;
  critica: number | null;
  pendientes: number;
}

export type Tendencia = 'MEJORA' | 'ESTABLE' | 'BAJA' | 'SIN_DATOS';

export const ETIQUETA_TENDENCIA: Readonly<Record<Tendencia, string>> = {
  MEJORA: 'Mejorando',
  ESTABLE: 'Estable',
  BAJA: 'Bajando',
  SIN_DATOS: 'Sin datos suficientes',
};

export const ICONO_TENDENCIA: Readonly<Record<Tendencia, string>> = {
  MEJORA: '📈',
  ESTABLE: '➡️',
  BAJA: '📉',
  SIN_DATOS: '—',
};

const RECOMENDACION: Readonly<Record<TipoPregunta, string>> = {
  LITERAL:
    'Reforzar la comprensión literal: releer el texto, subrayar personajes, lugares y hechos, y responder preguntas de "qué, quién, dónde".',
  INFERENCIAL:
    'Trabajar la inferencia: predecir lo que pasará, deducir causas y consecuencias, y explicar el significado de palabras por el contexto.',
  CRITICA:
    'Fortalecer el nivel crítico: pedir opiniones argumentadas, comparar el texto con su experiencia y valorar las acciones de los personajes.',
};

function estadoDe(porcentaje: number | null): EstadoNivel {
  if (porcentaje === null) {
    return 'SIN_DATOS';
  }
  if (porcentaje >= UMBRAL_DOMINIO) {
    return 'LOGRADO';
  }
  return porcentaje >= 50 ? 'PROCESO' : 'INICIO';
}

function porcentajeDe(resultado: Resultado, tipo: TipoPregunta): number | null {
  const nivel = resultado.desglose.find((d) => d.tipo === tipo);
  return nivel ? porcentajeAcierto(nivel) : null;
}

function redondear(valor: number): number {
  return Math.round(valor * 10) / 10;
}

function promedio(valores: readonly number[]): number {
  return valores.length ? redondear(valores.reduce((s, v) => s + v, 0) / valores.length) : 0;
}

function texto(valor: number | null): string {
  return valor === null ? '—' : `${valor}%`;
}

function fechaCorta(iso: string): string {
  return new Date(iso).toLocaleDateString('es-PE');
}

/** Ficha personalizada de un estudiante dentro del panel de seguimiento. */
@Injectable()
export class FichaEstudianteFacade {
  private readonly estudianteService = inject(EstudianteService);
  private readonly evaluacionService = inject(EvaluacionService);
  private readonly lecturaOralService = inject(LecturaOralService);
  private readonly pdf = inject(PdfExportService);
  private readonly notificaciones = inject(NotificacionService);

  readonly etiquetaEstado = ETIQUETA_ESTADO;
  readonly etiquetaTendencia = ETIQUETA_TENDENCIA;
  readonly iconoTendencia = ICONO_TENDENCIA;
  readonly etiquetaPredominante = ETIQUETA_PREDOMINANTE;
  readonly etiquetaFluidez = ETIQUETA_FLUIDEZ;

  readonly seleccionado = signal<FilaSeguimiento | null>(null);
  readonly estudiante = signal<Estudiante | null>(null);
  /** Evaluaciones en orden cronológico (de la más antigua a la más reciente). */
  readonly historial = signal<Resultado[]>([]);
  /** Lecturas en voz alta en orden cronológico. */
  readonly orales = signal<ResultadoLecturaOral[]>([]);
  readonly cargando = signal(false);
  readonly error = signal<string | null>(null);
  readonly exportando = signal(false);

  readonly abierta = computed(() => this.seleccionado() !== null);

  // ---------- Lectura en voz alta ----------
  readonly oral = computed(() => {
    const lista = this.orales();
    if (lista.length === 0) {
      return null;
    }
    const precisiones = lista.map((o) => o.precision);
    const promedioOral = promedio(precisiones);
    const ultima = lista[lista.length - 1];
    const anteriores = precisiones.slice(0, -1);
    const diferencia = anteriores.length ? redondear(ultima.precision - promedio(anteriores)) : 0;
    const total = (campo: 'correctas' | 'aproximadas' | 'omitidas' | 'palabrasTotal') =>
      lista.reduce((s, o) => s + o[campo], 0);
    let tendencia: Tendencia = 'ESTABLE';
    if (anteriores.length === 0) {
      tendencia = 'SIN_DATOS';
    } else if (diferencia >= 5) {
      tendencia = 'MEJORA';
    } else if (diferencia <= -5) {
      tendencia = 'BAJA';
    }
    const nivel: NivelFluidez = nivelFluidez(promedioOral);
    return {
      intentos: lista.length,
      promedio: promedioOral,
      mejor: Math.max(...precisiones),
      ultima: ultima.precision,
      ppm: Math.round(promedio(lista.map((o) => o.palabrasPorMinuto))),
      nivel,
      tendencia,
      diferencia,
      correctas: total('correctas'),
      aproximadas: total('aproximadas'),
      omitidas: total('omitidas'),
      palabras: total('palabrasTotal'),
    };
  });

  /** Lecturas en voz alta para mostrar: la más reciente primero. */
  readonly oralesRecientes = computed(() =>
    [...this.orales()]
      .reverse()
      .map((o) => ({ ...o, fechaCorta: fechaCorta(o.fecha), nivel: nivelFluidez(o.precision) })),
  );
  readonly nivelLector = computed(() => calcularNivel(this.estudiante()?.puntos ?? 0));

  readonly notas = computed(() => this.historial().map((r) => r.nota));
  readonly promedio = computed(() => promedio(this.notas()));
  readonly mejorNota = computed(() => (this.notas().length ? Math.max(...this.notas()) : null));
  readonly peorNota = computed(() => (this.notas().length ? Math.min(...this.notas()) : null));
  readonly ultimaNota = computed(() => this.notas().at(-1) ?? null);
  readonly calificativoPromedio = computed(() =>
    this.notas().length ? calificativo(this.promedio()) : null,
  );
  readonly puntosGanados = computed(() => this.historial().reduce((s, r) => s + r.puntosGanados, 0));

  /** Compara la última nota con el promedio de las anteriores. */
  readonly tendencia = computed<{ tipo: Tendencia; diferencia: number }>(() => {
    const notas = this.notas();
    if (notas.length < 2) {
      return { tipo: 'SIN_DATOS', diferencia: 0 };
    }
    const diferencia = redondear(notas[notas.length - 1] - promedio(notas.slice(0, -1)));
    const tipo: Tendencia = diferencia >= 1 ? 'MEJORA' : diferencia <= -1 ? 'BAJA' : 'ESTABLE';
    return { tipo, diferencia };
  });

  readonly niveles = computed<NivelFicha[]>(() =>
    TIPOS_PREGUNTA.map((tipo) => {
      const acumulado = this.historial()
        .flatMap((r) => r.desglose)
        .filter((d) => d.tipo === tipo)
        .reduce(
          (acc, d) => ({
            tipo,
            correctas: acc.correctas + d.correctas,
            total: acc.total + d.total,
            pendientes: acc.pendientes + d.pendientes,
          }),
          { tipo, correctas: 0, total: 0, pendientes: 0 } as DesgloseNivel,
        );
      const porcentaje = porcentajeAcierto(acumulado);
      return {
        tipo,
        etiqueta: ETIQUETA_TIPO[tipo],
        correctas: acumulado.correctas,
        evaluadas: acumulado.total - acumulado.pendientes,
        pendientes: acumulado.pendientes,
        porcentaje,
        estado: estadoDe(porcentaje),
      };
    }),
  );

  readonly predominante = computed(() =>
    dificultadPredominante(
      this.niveles().map((n) => ({
        tipo: n.tipo,
        correctas: n.correctas,
        total: n.evaluadas + n.pendientes,
        pendientes: n.pendientes,
      })),
    ),
  );

  readonly distribucion = computed(() => {
    const conteo: Record<Calificativo['codigo'], number> = { AD: 0, A: 0, B: 0, C: 0 };
    this.notas().forEach((n) => conteo[calificativo(n).codigo]++);
    return (['AD', 'A', 'B', 'C'] as const).map((codigo) => ({ codigo, cantidad: conteo[codigo] }));
  });

  /** Historial para mostrar: la evaluación más reciente primero. */
  readonly evaluaciones = computed<EvaluacionFicha[]>(() =>
    [...this.historial()].reverse().map((r) => ({
      id: r.id,
      fecha: fechaCorta(r.fecha),
      lectura: r.lecturaTitulo,
      nota: r.nota,
      calificativo: calificativo(r.nota),
      literal: porcentajeDe(r, 'LITERAL'),
      inferencial: porcentajeDe(r, 'INFERENCIAL'),
      critica: porcentajeDe(r, 'CRITICA'),
      pendientes: r.desglose.reduce((s, d) => s + d.pendientes, 0),
    })),
  );

  readonly recomendaciones = computed<string[]>(() => {
    if (this.historial().length === 0) {
      return ['Aún no tiene lecturas resueltas: motívelo a completar su primera lectura.'];
    }
    const lista = this.niveles()
      .filter((n) => n.estado === 'PROCESO' || n.estado === 'INICIO')
      .sort((a, b) => (a.porcentaje ?? 0) - (b.porcentaje ?? 0))
      .map((n) => RECOMENDACION[n.tipo]);
    const pendientes = this.niveles().reduce((s, n) => s + n.pendientes, 0);
    if (pendientes > 0) {
      lista.push(`Tiene ${pendientes} respuesta(s) crítica(s) por revisar en "Revisión crítica".`);
    }
    const oral = this.oral();
    if (oral && oral.promedio < 85) {
      lista.push(
        `Lectura en voz alta: ${oral.promedio}% de palabras bien leídas. Practique la lectura en voz alta a diario (lectura en eco o coral) y repase las palabras que más le cuestan.`,
      );
    }
    if (this.tendencia().tipo === 'BAJA') {
      lista.push('Su última nota bajó respecto a las anteriores: conviene conversar con él o ella y acompañar la siguiente lectura.');
    }
    if (lista.length === 0) {
      lista.push('Domina los tres niveles de comprensión: propóngale lecturas de mayor dificultad.');
    }
    return lista;
  });

  abrir(fila: FilaSeguimiento): void {
    this.seleccionado.set(fila);
    this.estudiante.set(null);
    this.historial.set([]);
    this.orales.set([]);
    this.error.set(null);
    this.cargando.set(true);
    forkJoin({
      estudiante: this.estudianteService.obtener(fila.estudianteId),
      historial: this.evaluacionService.historial(fila.estudianteId),
      orales: this.lecturaOralService.historial(fila.estudianteId),
    }).subscribe({
      next: ({ estudiante, historial, orales }) => {
        this.estudiante.set(estudiante);
        this.historial.set([...historial].sort((a, b) => a.fecha.localeCompare(b.fecha)));
        this.orales.set([...orales].sort((a, b) => a.fecha.localeCompare(b.fecha)));
        this.cargando.set(false);
      },
      error: (e: unknown) => {
        this.error.set(mensajeDeError(e));
        this.cargando.set(false);
      },
    });
  }

  cerrar(): void {
    this.seleccionado.set(null);
  }

  async exportarPdf(): Promise<void> {
    const fila = this.seleccionado();
    if (!fila) {
      return;
    }
    this.exportando.set(true);
    try {
      await this.pdf.exportarDocumento({
        titulo: 'I.E. Micaela Bastidas Puyucahua — Ficha del estudiante',
        subtitulo: `${fila.nombre} · ${fila.grado}.º grado · Generado el ${new Date().toLocaleDateString('es-PE')}`,
        lineas: this.lineasResumen(),
        tablas: [
          {
            titulo: 'Niveles de comprensión',
            columnas: ['Nivel', 'Correctas', 'Evaluadas', 'Pendientes', '% acierto', 'Estado'],
            filas: this.niveles().map((n) => [
              n.etiqueta,
              n.correctas,
              n.evaluadas,
              n.pendientes,
              texto(n.porcentaje),
              ETIQUETA_ESTADO[n.estado],
            ]),
          },
          {
            titulo: 'Historial de lecturas',
            columnas: ['Fecha', 'Lectura', 'Nota', 'Calificativo', 'Literal', 'Inferencial', 'Crítico'],
            filas: this.evaluaciones().map((e) => [
              e.fecha,
              e.lectura,
              e.nota,
              `${e.calificativo.codigo} · ${e.calificativo.descripcion}`,
              texto(e.literal),
              texto(e.inferencial),
              texto(e.critica),
            ]),
          },
          {
            titulo: 'Lectura en voz alta',
            columnas: ['Fecha', 'Lectura', '% correcto', 'Bien', 'Mal vocalizadas', 'Faltantes', 'Palabras/min', 'Nivel'],
            filas: this.oralesRecientes().map((o) => [
              o.fechaCorta,
              o.lecturaTitulo,
              `${o.precision}%`,
              o.correctas,
              o.aproximadas,
              o.omitidas,
              o.palabrasPorMinuto,
              ETIQUETA_FLUIDEZ[o.nivel],
            ]),
          },
          {
            titulo: 'Recomendaciones pedagógicas',
            columnas: ['Recomendación'],
            filas: this.recomendaciones().map((r) => [r]),
          },
        ],
        archivo: `ficha-${fila.nombre.toLowerCase().replace(/\s+/g, '-')}.pdf`,
      });
      this.notificaciones.exito('Ficha PDF generada.');
    } catch {
      this.notificaciones.error('No se pudo generar el PDF.');
    } finally {
      this.exportando.set(false);
    }
  }

  private lineasResumen(): string[] {
    const e = this.estudiante();
    const nivel = this.nivelLector();
    const cal = this.calificativoPromedio();
    const tendencia = this.tendencia();
    return [
      `Puntos: ${e?.puntos ?? 0} · Nivel lector: ${nivel.nombre} · Insignias: ${
        e?.insignias.map((i) => i.nombre).join(', ') || 'ninguna'
      }`,
      `Lecturas completadas: ${this.historial().length} · Promedio: ${this.promedio()}${
        cal ? ` (${cal.codigo} · ${cal.descripcion})` : ''
      } · Mejor nota: ${this.mejorNota() ?? '—'} · Nota más baja: ${this.peorNota() ?? '—'} · Última nota: ${
        this.ultimaNota() ?? '—'
      }`,
      `Tendencia: ${ETIQUETA_TENDENCIA[tendencia.tipo]}${
        tendencia.tipo === 'SIN_DATOS' ? '' : ` (${tendencia.diferencia > 0 ? '+' : ''}${tendencia.diferencia})`
      } · Dificultad predominante: ${ETIQUETA_PREDOMINANTE[this.predominante()]}`,
      this.lineaOral(),
    ];
  }

  private lineaOral(): string {
    const oral = this.oral();
    if (!oral) {
      return 'Lectura en voz alta: aún no tiene lecturas en voz alta registradas.';
    }
    return `Lectura en voz alta: ${oral.promedio}% de palabras bien leídas en promedio (${ETIQUETA_FLUIDEZ[oral.nivel]}) · ${oral.intentos} lectura(s) · Mejor: ${oral.mejor}% · Última: ${oral.ultima}% · ${oral.ppm} palabras por minuto`;
  }
}
