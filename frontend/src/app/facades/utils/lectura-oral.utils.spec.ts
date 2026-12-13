import {
  alinear,
  estadoPorSimilitud,
  levenshtein,
  nivelFluidez,
  normalizar,
  palabras,
  palabrasPorMinuto,
  resumir,
  segmentar,
  similitud,
} from './lectura-oral.utils';

describe('lectura-oral.utils', () => {
  it('normaliza sin mayúsculas, tildes ni signos y conserva la ñ', () => {
    expect(normalizar('¡Él NIÑO corrió, rápido!')).toBe('el niño corrio rapido');
    expect(palabras('  «¿Crees que...?»  ')).toEqual(['crees', 'que']);
    expect(palabras('')).toEqual([]);
  });

  it('segmenta el texto sin perder separadores y numera las palabras', () => {
    const segmentos = segmentar('Hola, niño-bueno. Fin');
    expect(segmentos.map((s) => s.texto).join('')).toBe('Hola, niño-bueno. Fin');
    expect(segmentos.filter((s) => s.indice !== null).map((s) => [s.texto, s.indice])).toEqual([
      ['Hola', 0],
      ['niño-bueno', 1],
      ['Fin', 3],
    ]);
    expect(segmentar('')).toEqual([]);
  });

  it('calcula distancia de Levenshtein y similitud con coincidencia parcial', () => {
    expect(levenshtein('casa', 'casa')).toBe(0);
    expect(levenshtein('', 'sol')).toBe(3);
    expect(levenshtein('gato', 'pato')).toBe(1);
    expect(similitud('a', 'a')).toBe(1);
    expect(similitud('', '')).toBe(1);
    expect(similitud('caminaba', 'camina')).toBe(0.75);
    expect(similitud('perro', 'gato')).toBeLessThan(0.5);
    expect(estadoPorSimilitud(0.9)).toBe('CORRECTA');
    expect(estadoPorSimilitud(0.6)).toBe('APROXIMADA');
    expect(estadoPorSimilitud(0.2)).toBe('OMITIDA');
  });

  it('marca palabras correctas, mal vocalizadas y faltantes al terminar', () => {
    const texto = palabras('El pequeño colibrí llevaba gotas de agua');
    const leido = palabras('el pequeño colibri lleba agua');
    expect(alinear(texto, leido, true)).toEqual([
      'CORRECTA',
      'CORRECTA',
      'CORRECTA',
      'APROXIMADA',
      'OMITIDA',
      'OMITIDA',
      'CORRECTA',
    ]);
  });

  it('durante la lectura deja como pendientes las palabras aún no alcanzadas', () => {
    const texto = palabras('Un día se desató un gran incendio en el bosque');
    expect(alinear(texto, palabras('un dia se desato'), false)).toEqual([
      'CORRECTA',
      'CORRECTA',
      'CORRECTA',
      'CORRECTA',
      ...Array(6).fill('PENDIENTE'),
    ]);
    // Una palabra saltada en medio sí se marca como faltante.
    expect(alinear(texto, palabras('un dia desato un gran'), false).slice(0, 7)).toEqual([
      'CORRECTA',
      'CORRECTA',
      'OMITIDA',
      'CORRECTA',
      'CORRECTA',
      'CORRECTA',
      'PENDIENTE',
    ]);
    expect(alinear(texto, [], false).every((e) => e === 'PENDIENTE')).toBe(true);
    expect(alinear(texto, [], true).every((e) => e === 'OMITIDA')).toBe(true);
    expect(alinear([], ['hola'], true)).toEqual([]);
  });

  it('ignora palabras extra que no están en el texto', () => {
    expect(alinear(palabras('el sol brilla'), palabras('eh el sol este brilla'), true)).toEqual([
      'CORRECTA',
      'CORRECTA',
      'CORRECTA',
    ]);
  });

  it('resume el porcentaje, la velocidad y el nivel de fluidez', () => {
    const resumen = resumir(['CORRECTA', 'CORRECTA', 'APROXIMADA', 'OMITIDA']);
    expect(resumen).toEqual({ palabrasTotal: 4, correctas: 2, aproximadas: 1, omitidas: 1, precision: 62.5 });
    expect(resumir([]).precision).toBe(0);
    expect(palabrasPorMinuto(resumen, 30)).toBe(6);
    expect(palabrasPorMinuto(resumen, 0)).toBe(0);
    expect(nivelFluidez(90)).toBe('LOGRADO');
    expect(nivelFluidez(70)).toBe('PROCESO');
    expect(nivelFluidez(40)).toBe('INICIO');
  });
});
