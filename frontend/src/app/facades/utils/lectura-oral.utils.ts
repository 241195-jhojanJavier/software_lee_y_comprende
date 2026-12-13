/**
 * Evaluación de la lectura en voz alta: compara lo que reconoce el micrófono
 * con el texto de la lectura, palabra por palabra.
 */

export type EstadoPalabra = 'PENDIENTE' | 'CORRECTA' | 'APROXIMADA' | 'OMITIDA';

/** Fragmento del texto original: una palabra (con índice) o un separador (espacios, signos). */
export interface SegmentoTexto {
  texto: string;
  indice: number | null;
}

export interface ResumenLecturaOral {
  palabrasTotal: number;
  correctas: number;
  aproximadas: number;
  omitidas: number;
  /** Porcentaje de lectura correcta (0–100). Las aproximadas valen la mitad. */
  precision: number;
}

/** Similitud mínima para considerar una palabra bien leída. */
export const UMBRAL_CORRECTA = 0.8;
/** Similitud mínima para considerar una palabra leída con mala vocalización. */
export const UMBRAL_APROXIMADA = 0.5;

const PALABRA = /[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu;

/** Minúsculas, sin tildes ni signos de puntuación (la ñ se conserva). */
export function normalizar(texto: string): string {
  return texto
    .toLowerCase()
    .replace(/ñ/g, '\u0000')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\u0000/g, 'ñ')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Palabras normalizadas de un texto. */
export function palabras(texto: string): string[] {
  const limpio = normalizar(texto);
  return limpio ? limpio.split(' ') : [];
}

/** Divide el texto original en palabras y separadores, para poder resaltarlo sin alterarlo. */
export function segmentar(texto: string): SegmentoTexto[] {
  const segmentos: SegmentoTexto[] = [];
  let ultimo = 0;
  let indice = 0;
  for (const coincidencia of texto.matchAll(PALABRA)) {
    const inicio = coincidencia.index ?? 0;
    if (inicio > ultimo) {
      segmentos.push({ texto: texto.slice(ultimo, inicio), indice: null });
    }
    // Una palabra con guion o apóstrofo puede normalizarse en varias: se cuenta cada una.
    const partes = palabras(coincidencia[0]).length || 1;
    segmentos.push({ texto: coincidencia[0], indice });
    indice += partes;
    ultimo = inicio + coincidencia[0].length;
  }
  if (ultimo < texto.length) {
    segmentos.push({ texto: texto.slice(ultimo), indice: null });
  }
  return segmentos;
}

export function levenshtein(a: string, b: string): number {
  if (a === b) {
    return 0;
  }
  if (!a.length || !b.length) {
    return Math.max(a.length, b.length);
  }
  let anterior = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const actual = [i];
    for (let j = 1; j <= b.length; j++) {
      const costo = a[i - 1] === b[j - 1] ? 0 : 1;
      actual[j] = Math.min(anterior[j] + 1, actual[j - 1] + 1, anterior[j - 1] + costo);
    }
    anterior = actual;
  }
  return anterior[b.length];
}

/** Similitud entre 0 y 1 (1 = idénticas), con bonificación por coincidencia parcial del inicio. */
export function similitud(a: string, b: string): number {
  if (a === b) {
    return 1;
  }
  const maximo = Math.max(a.length, b.length);
  if (maximo === 0) {
    return 1;
  }
  const base = 1 - levenshtein(a, b) / maximo;
  const corta = a.length < b.length ? a : b;
  const larga = a.length < b.length ? b : a;
  // "caminaba" reconocido como "camina": el reconocedor a veces corta finales.
  const parcial = corta.length >= 4 && larga.startsWith(corta) ? 0.75 : 0;
  return Math.max(base, parcial);
}

export function estadoPorSimilitud(valor: number): EstadoPalabra {
  if (valor >= UMBRAL_CORRECTA) {
    return 'CORRECTA';
  }
  return valor >= UMBRAL_APROXIMADA ? 'APROXIMADA' : 'OMITIDA';
}

/** Costo de emparejar una palabra del texto con una reconocida. */
function costoSustitucion(valor: number): number {
  if (valor >= UMBRAL_CORRECTA) {
    return 0;
  }
  // Mala vocalización: más barata que omitir + insertar (costo 2), pero no gratis.
  return valor >= UMBRAL_APROXIMADA ? 0.6 + (UMBRAL_CORRECTA - valor) : Number.POSITIVE_INFINITY;
}

/**
 * Alinea las palabras reconocidas con las del texto (programación dinámica, como
 * Levenshtein a nivel de palabras) y devuelve el estado de cada palabra del texto.
 *
 * @param final si es false (lectura en curso), las palabras del final del texto que
 *   aún no se alcanzaron quedan como PENDIENTE en vez de OMITIDA.
 */
export function alinear(referencia: readonly string[], reconocidas: readonly string[], final: boolean): EstadoPalabra[] {
  const n = referencia.length;
  const m = reconocidas.length;
  if (n === 0) {
    return [];
  }
  if (m === 0) {
    return referencia.map(() => (final ? 'OMITIDA' : 'PENDIENTE'));
  }
  const OMITIR = 1;
  const INSERTAR = 1;
  // costo[i][j]: mejor alineación de referencia[0..i) con reconocidas[0..j)
  const costo: Float64Array[] = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
  const sim: Float64Array[] = Array.from({ length: n }, () => new Float64Array(m));
  for (let j = 1; j <= m; j++) {
    costo[0][j] = j * INSERTAR;
  }
  for (let i = 1; i <= n; i++) {
    costo[i][0] = i * OMITIR;
    for (let j = 1; j <= m; j++) {
      const s = similitud(referencia[i - 1], reconocidas[j - 1]);
      sim[i - 1][j - 1] = s;
      costo[i][j] = Math.min(
        costo[i - 1][j - 1] + costoSustitucion(s),
        costo[i - 1][j] + OMITIR,
        costo[i][j - 1] + INSERTAR,
      );
    }
  }

  // Durante la lectura, el estudiante solo llegó hasta cierta palabra: se elige el
  // prefijo del texto que mejor explica lo reconocido.
  // Ante empate se prefiere el prefijo más corto, para no marcar omisiones por adelantado.
  let filaFinal = n;
  if (!final) {
    filaFinal = 0;
    for (let i = 1; i <= n; i++) {
      if (costo[i][m] < costo[filaFinal][m] - 1e-9) {
        filaFinal = i;
      }
    }
  }

  const estados: EstadoPalabra[] = referencia.map((_, i) => (final || i < filaFinal ? 'OMITIDA' : 'PENDIENTE'));
  let i = filaFinal;
  let j = m;
  while (i > 0 && j > 0) {
    const s = sim[i - 1][j - 1];
    if (Math.abs(costo[i][j] - (costo[i - 1][j - 1] + costoSustitucion(s))) < 1e-9) {
      estados[i - 1] = estadoPorSimilitud(s);
      i--;
      j--;
    } else if (Math.abs(costo[i][j] - (costo[i - 1][j] + OMITIR)) < 1e-9) {
      estados[i - 1] = 'OMITIDA';
      i--;
    } else {
      j--;
    }
  }
  return estados;
}

export function resumir(estados: readonly EstadoPalabra[]): ResumenLecturaOral {
  const contar = (estado: EstadoPalabra) => estados.filter((e) => e === estado).length;
  const correctas = contar('CORRECTA');
  const aproximadas = contar('APROXIMADA');
  const total = estados.length;
  return {
    palabrasTotal: total,
    correctas,
    aproximadas,
    omitidas: total - correctas - aproximadas,
    precision: total ? Math.round(((correctas + aproximadas * 0.5) / total) * 1000) / 10 : 0,
  };
}

/** Palabras leídas (correctas o aproximadas) por minuto. */
export function palabrasPorMinuto(resumen: ResumenLecturaOral, segundos: number): number {
  return segundos > 0 ? Math.round(((resumen.correctas + resumen.aproximadas) / segundos) * 60) : 0;
}

export type NivelFluidez = 'LOGRADO' | 'PROCESO' | 'INICIO';

export function nivelFluidez(precision: number): NivelFluidez {
  if (precision >= 85) {
    return 'LOGRADO';
  }
  return precision >= 60 ? 'PROCESO' : 'INICIO';
}

export const ETIQUETA_FLUIDEZ: Readonly<Record<NivelFluidez, string>> = {
  LOGRADO: 'Lee con fluidez',
  PROCESO: 'En proceso',
  INICIO: 'Necesita apoyo',
};
