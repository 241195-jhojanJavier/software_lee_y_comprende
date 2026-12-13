import { TipoPregunta } from '../models/dominio.model';
import { DesgloseNivel } from '../models/evaluacion.model';

/** Reglas que el backend aplica al calificar (replicadas para el modo simulado). */
export const UMBRAL_LOGRO = 0.75;

export function calcularNota(desglose: readonly DesgloseNivel[]): number {
  const evaluadas = desglose.reduce((suma, d) => suma + d.total - d.pendientes, 0);
  if (evaluadas === 0) {
    return 0;
  }
  const correctas = desglose.reduce((suma, d) => suma + d.correctas, 0);
  return Math.round((20 * correctas) / evaluadas);
}

const MENSAJES: Readonly<Record<TipoPregunta, { logro: string; mejora: string }>> = {
  LITERAL: {
    logro: 'Nivel literal: ¡muy bien! Identificas con precisión la información explícita del texto.',
    mejora: 'Nivel literal: relee el texto y subraya datos clave como personajes, lugares, fechas y cifras.',
  },
  INFERENCIAL: {
    logro: 'Nivel inferencial: ¡excelente! Deduces ideas que no están escritas directamente.',
    mejora: 'Nivel inferencial: practica preguntándote «¿por qué ocurrió?» y «¿qué quiso decir el autor?».',
  },
  CRITICA: {
    logro: 'Nivel crítico: argumentas tu opinión con buenas razones. ¡Sigue así!',
    mejora: 'Nivel crítico: fundamenta tu opinión con ejemplos del texto y de tu vida diaria.',
  },
};

export function retroalimentar(desglose: readonly DesgloseNivel[]): string[] {
  return desglose.map((d) => {
    if (d.pendientes > 0) {
      return 'Nivel crítico: tu docente revisará tu respuesta y te dará una valoración.';
    }
    const logro = d.total > 0 && d.correctas / d.total >= UMBRAL_LOGRO;
    return logro ? MENSAJES[d.tipo].logro : MENSAJES[d.tipo].mejora;
  });
}
