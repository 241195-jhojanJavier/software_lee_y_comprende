export type Grado = 1 | 2 | 3 | 4 | 5;
export const GRADOS: readonly Grado[] = [1, 2, 3, 4, 5];

export type Area = 'Comunicación' | 'Ciencia y Tecnología' | 'Personal Social' | 'Arte y Cultura';
export const AREAS: readonly Area[] = [
  'Comunicación',
  'Ciencia y Tecnología',
  'Personal Social',
  'Arte y Cultura',
];

export type Dificultad = 'BASICA' | 'INTERMEDIA' | 'AVANZADA';
export const DIFICULTADES: readonly Dificultad[] = ['BASICA', 'INTERMEDIA', 'AVANZADA'];
export const ETIQUETA_DIFICULTAD: Readonly<Record<Dificultad, string>> = {
  BASICA: 'Básica',
  INTERMEDIA: 'Intermedia',
  AVANZADA: 'Avanzada',
};

export type TipoPregunta = 'LITERAL' | 'INFERENCIAL' | 'CRITICA';
export const TIPOS_PREGUNTA: readonly TipoPregunta[] = ['LITERAL', 'INFERENCIAL', 'CRITICA'];
export const ETIQUETA_TIPO: Readonly<Record<TipoPregunta, string>> = {
  LITERAL: 'Literal',
  INFERENCIAL: 'Inferencial',
  CRITICA: 'Crítico',
};

export interface Pregunta {
  id: number;
  tipo: TipoPregunta;
  enunciado: string;
  opciones: string[];
  respuestaCorrecta: number | null;
}

export interface Lectura {
  id: number;
  titulo: string;
  area: Area;
  dificultad: Dificultad;
  grado: Grado;
  texto: string;
  preguntas: Pregunta[];
}

export type LecturaGuardar = Omit<Lectura, 'id'>;

export interface Insignia {
  codigo: string;
  nombre: string;
  descripcion: string;
  icono: string;
}

export interface Estudiante {
  id: number;
  nombres: string;
  grado: Grado;
  puntos: number;
  insignias: Insignia[];
}

export interface EstudianteRegistro {
  nombres: string;
  grado: Grado;
  contrasena: string;
}

/** ADMINISTRADOR es el superadministrador: ve el sistema completo. */
export type Rol = 'ESTUDIANTE' | 'DOCENTE' | 'ADMINISTRADOR';

export const ETIQUETA_ROL: Readonly<Record<Rol, string>> = {
  ESTUDIANTE: 'Estudiante',
  DOCENTE: 'Docente',
  ADMINISTRADOR: 'Superadministrador',
};

/** Ruta de inicio de cada rol después de ingresar. */
export const INICIO_POR_ROL: Readonly<Record<Rol, string>> = {
  ESTUDIANTE: '/estudiante',
  DOCENTE: '/docente',
  ADMINISTRADOR: '/admin',
};

export interface Sesion {
  token: string;
  rol: Rol;
  nombre: string;
  usuarioId: number;
  /** Grado a cargo (solo docentes). */
  grado?: Grado;
}

export interface CredencialesDocente {
  usuario: string;
  contrasena: string;
  /** Grado a cargo que elige el docente; el superadministrador lo omite. */
  grado?: Grado;
}

export interface LoginEstudiante {
  estudianteId: number;
  contrasena: string;
}

// ---------- Superadministrador ----------
export interface ResumenSistema {
  estudiantes: number;
  docentes: number;
  lecturas: number;
  evaluaciones: number;
  evaluacionesPendientes: number;
  promedioGeneral: number;
  estudiantesPorGrado: { grado: Grado; estudiantes: number }[];
}

export interface UsuarioSistema {
  id: number;
  usuario: string;
  nombre: string;
  rol: Rol;
  grado: Grado | null;
  activo: boolean;
  puntos: number;
  evaluaciones: number;
  fechaCreacion: string | null;
}

export interface NuevoDocente {
  usuario: string;
  nombres: string;
  apellidos: string;
  contrasena: string;
  /** Grado a cargo del docente. */
  grado: Grado;
}
