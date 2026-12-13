import { Grado, Insignia, TipoPregunta } from './dominio.model';

export interface RespuestaPregunta {
  preguntaId: number;
  opcion: number | null;
  texto: string | null;
}

export interface EnvioRespuestas {
  lecturaId: number;
  estudianteId: number;
  respuestas: RespuestaPregunta[];
}

export interface DesgloseNivel {
  tipo: TipoPregunta;
  correctas: number;
  total: number;
  pendientes: number;
}

export interface Resultado {
  id: number;
  lecturaId: number;
  lecturaTitulo: string;
  estudianteId: number;
  nota: number;
  desglose: DesgloseNivel[];
  retroalimentacion: string[];
  puntosGanados: number;
  insigniasNuevas: Insignia[];
  fecha: string;
}

export type PuntajeCritico = 0 | 0.5 | 1;

export interface RespuestaCriticaPendiente {
  id: number;
  resultadoId: number;
  estudianteNombre: string;
  grado: Grado;
  lecturaTitulo: string;
  enunciado: string;
  texto: string;
}

export interface RevisionCritica {
  puntaje: PuntajeCritico;
  comentario: string;
}

export interface RegistroSeguimiento {
  estudianteId: number;
  estudianteNombre: string;
  grado: Grado;
  lecturasCompletadas: number;
  promedio: number;
  desglose: DesgloseNivel[];
  /** Cantidad de lecturas en voz alta registradas. */
  lecturasOrales?: number;
  /** Promedio del porcentaje de lectura correcta en voz alta (null si no hay). */
  precisionOral?: number | null;
}

// ---------- Lectura en voz alta ----------
export interface EnvioLecturaOral {
  lecturaId: number;
  estudianteId: number;
  palabrasTotal: number;
  correctas: number;
  aproximadas: number;
  omitidas: number;
  duracionSegundos: number;
}

export interface ResultadoLecturaOral extends EnvioLecturaOral {
  id: number;
  lecturaTitulo: string;
  /** Porcentaje de lectura correcta (0–100); las palabras aproximadas valen la mitad. */
  precision: number;
  palabrasPorMinuto: number;
  fecha: string;
}

/** Dificultad tal como la guarda el backend (enum Dificultad de la entidad Lectura). */
export type DificultadBd = 'BAJA' | 'MEDIA' | 'ALTA';

/**
 * Respuesta de GET /api/reportes. El backend arma la consulta con Criteria JPA
 * (EvaluacionSpecification + LecturaSpecification) según los filtros enviados.
 */
export interface ReporteResumen {
  grado?: number | null;
  totalEvaluaciones: number;
  evaluacionesPendientes: number;
  promedioVigesimal: number;
  dificultadPredominante?: DificultadBd | null;
  lecturasPorDificultad: Partial<Record<DificultadBd, number>>;
}

/** Filtros de GET /api/reportes: cada uno se convierte en un predicado en el backend. */
export interface FiltroReporte {
  grado?: Grado;
  lecturaId?: number;
  estudianteId?: number;
}
