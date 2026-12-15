import { HttpErrorResponse } from '@angular/common/http';
import { mensajeHttp } from '../../interceptors/error.interceptor';
import { TipoPregunta } from '../../services/models/dominio.model';
import { DesgloseNivel } from '../../services/models/evaluacion.model';

export function mensajeDeError(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    return mensajeHttp(error);
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'Ocurrió un error inesperado.';
}

// ---------- Progreso del estudiante ----------
export interface NivelLector {
  nombre: string;
  siguiente: string | null;
  puntosFaltantes: number;
  progreso: number;
}

const NIVELES = [
  { nombre: 'Lector Inicial', minimo: 0 },
  { nombre: 'Lector en Proceso', minimo: 100 },
  { nombre: 'Lector Destacado', minimo: 250 },
  { nombre: 'Lector Experto', minimo: 500 },
] as const;

export function calcularNivel(puntos: number): NivelLector {
  const indice = NIVELES.reduce((acc, n, i) => (puntos >= n.minimo ? i : acc), 0);
  const actual = NIVELES[indice];
  const siguiente = NIVELES.at(indice + 1);
  if (!siguiente) {
    return { nombre: actual.nombre, siguiente: null, puntosFaltantes: 0, progreso: 100 };
  }
  const rango = siguiente.minimo - actual.minimo;
  return {
    nombre: actual.nombre,
    siguiente: siguiente.nombre,
    puntosFaltantes: siguiente.minimo - puntos,
    progreso: Math.round(((puntos - actual.minimo) / rango) * 100),
  };
}

// ---------- Calificación vigesimal (escala MINEDU) ----------
export interface Calificativo {
  codigo: 'AD' | 'A' | 'B' | 'C';
  descripcion: string;
}

export function calificativo(nota: number): Calificativo {
  if (nota >= 18) {
    return { codigo: 'AD', descripcion: 'Logro destacado' };
  }
  if (nota >= 14) {
    return { codigo: 'A', descripcion: 'Logro esperado' };
  }
  if (nota >= 11) {
    return { codigo: 'B', descripcion: 'En proceso' };
  }
  return { codigo: 'C', descripcion: 'En inicio' };
}

// ---------- Dificultad predominante ----------
export type DificultadPredominante = TipoPregunta | 'NINGUNA' | 'SIN_DATOS';

/** Porcentaje mínimo para considerar que un nivel está logrado. */
export const UMBRAL_DOMINIO = 75;

export function porcentajeAcierto(desglose: DesgloseNivel): number | null {
  const evaluadas = desglose.total - desglose.pendientes;
  return evaluadas > 0 ? Math.round((desglose.correctas / evaluadas) * 100) : null;
}

/**
 * Nivel de comprensión con menor porcentaje de acierto. Si todos superan el
 * umbral de dominio, no hay dificultad predominante.
 */
export function dificultadPredominante(desglose: readonly DesgloseNivel[]): DificultadPredominante {
  const evaluados = desglose
    .map((d) => ({ tipo: d.tipo, porcentaje: porcentajeAcierto(d) }))
    .filter((d): d is { tipo: TipoPregunta; porcentaje: number } => d.porcentaje !== null);
  if (evaluados.length === 0) {
    return 'SIN_DATOS';
  }
  const peor = evaluados.reduce((min, d) => (d.porcentaje < min.porcentaje ? d : min), evaluados[0]);
  return peor.porcentaje >= UMBRAL_DOMINIO ? 'NINGUNA' : peor.tipo;
}

/** Valor más frecuente (moda) de las dificultades de un grupo. */
export function dificultadDelGrupo(valores: readonly DificultadPredominante[]): DificultadPredominante {
  const conteo = new Map<DificultadPredominante, number>();
  valores
    .filter((v) => v !== 'SIN_DATOS')
    .forEach((v) => conteo.set(v, (conteo.get(v) ?? 0) + 1));
  let moda: DificultadPredominante = 'SIN_DATOS';
  let maximo = 0;
  conteo.forEach((cantidad, valor) => {
    if (cantidad > maximo) {
      moda = valor;
      maximo = cantidad;
    }
  });
  return moda;
}

export const ETIQUETA_PREDOMINANTE: Readonly<Record<DificultadPredominante, string>> = {
  LITERAL: 'Literal',
  INFERENCIAL: 'Inferencial',
  CRITICA: 'Crítico',
  NINGUNA: 'Sin dificultad',
  SIN_DATOS: 'Sin datos',
};
