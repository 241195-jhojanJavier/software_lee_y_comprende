import {
  AREAS,
  Area,
  DIFICULTADES,
  Dificultad,
  ETIQUETA_DIFICULTAD,
  GRADOS,
  Grado,
  Pregunta,
  TIPOS_PREGUNTA,
  TipoPregunta,
} from '../../services/models/dominio.model';

/** Datos que se pudieron reconocer del archivo o texto importado. */
export interface LecturaImportada {
  titulo?: string;
  area?: Area;
  dificultad?: Dificultad;
  grado?: Grado;
  texto?: string;
  preguntas: Pregunta[];
}

export interface ResultadoImportacion {
  lectura: LecturaImportada;
  avisos: string[];
}

export const EXTENSIONES_IMPORTABLES = ['.txt', '.md', '.json'];
export const TAMANO_MAXIMO_IMPORTACION = 1024 * 1024;

export const PLANTILLA_IMPORTACION = `Título: El colibrí y el incendio
Área: Comunicación
Grado: 1
Dificultad: Básica

Texto:
Había una vez un gran incendio en el bosque. Todos los animales huían asustados,
pero un pequeño colibrí volaba hacia el río y llevaba gotas de agua en su pico...

Preguntas:
[LITERAL] ¿Qué llevaba el colibrí en su pico?
a) Hojas
*b) Gotas de agua
c) Semillas
d) Ramas

[INFERENCIAL] ¿Por qué crees que el colibrí seguía volando?
a) Porque estaba perdido
*b) Porque quería ayudar aunque fuera poco
c) Porque tenía hambre

[CRITICA] ¿Qué opinas de la actitud del colibrí? Explica tu respuesta.
`;

// ---------- Normalización de valores ----------
function sinTildes(valor: string): string {
  return valor
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

function aArea(valor: unknown): Area | undefined {
  const buscado = sinTildes(String(valor ?? ''));
  return AREAS.find((a) => sinTildes(a) === buscado || (buscado.length >= 4 && sinTildes(a).startsWith(buscado)));
}

function aDificultad(valor: unknown): Dificultad | undefined {
  const buscado = sinTildes(String(valor ?? ''));
  return DIFICULTADES.find((d) => sinTildes(d) === buscado || sinTildes(ETIQUETA_DIFICULTAD[d]) === buscado);
}

function aGrado(valor: unknown): Grado | undefined {
  const numero = Number(String(valor ?? '').match(/\d/)?.[0]);
  return GRADOS.find((g) => g === numero);
}

function aTipo(valor: unknown): TipoPregunta | undefined {
  const buscado = sinTildes(String(valor ?? ''));
  if (buscado.startsWith('crit')) {
    return 'CRITICA';
  }
  return TIPOS_PREGUNTA.find((t) => sinTildes(t) === buscado || buscado.startsWith(sinTildes(t).slice(0, 4)));
}

function tituloDesdeArchivo(nombre: string): string {
  const base = nombre.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
  return base.charAt(0).toUpperCase() + base.slice(1);
}

// ---------- JSON ----------
function preguntaDesdeJson(dato: unknown, indice: number, avisos: string[]): Pregunta | null {
  const p = (dato ?? {}) as Record<string, unknown>;
  const tipo = aTipo(p['tipo']);
  const enunciado = String(p['enunciado'] ?? '').trim();
  if (!tipo || !enunciado) {
    avisos.push(`La pregunta ${indice + 1} no tiene tipo o enunciado válidos y se omitió.`);
    return null;
  }
  if (tipo === 'CRITICA') {
    return { id: 0, tipo, enunciado, opciones: [], respuestaCorrecta: null };
  }
  const opciones = Array.isArray(p['opciones']) ? p['opciones'].map((o) => String(o).trim()).filter(Boolean) : [];
  const correcta = Number(p['respuestaCorrecta']);
  return {
    id: 0,
    tipo,
    enunciado,
    opciones,
    respuestaCorrecta: Number.isInteger(correcta) && correcta >= 0 && correcta < opciones.length ? correcta : 0,
  };
}

function interpretarJson(contenido: string, avisos: string[]): LecturaImportada {
  let datos: unknown;
  try {
    datos = JSON.parse(contenido);
  } catch {
    throw new Error('El archivo JSON no tiene un formato válido.');
  }
  const objeto = (Array.isArray(datos) ? datos[0] : datos) as Record<string, unknown> | undefined;
  if (!objeto || typeof objeto !== 'object') {
    throw new Error('El archivo JSON no contiene una lectura.');
  }
  if (Array.isArray(datos) && datos.length > 1) {
    avisos.push(`El archivo trae ${datos.length} lecturas; se importó solo la primera.`);
  }
  const preguntasCrudas = Array.isArray(objeto['preguntas']) ? objeto['preguntas'] : [];
  return {
    titulo: typeof objeto['titulo'] === 'string' ? objeto['titulo'].trim() : undefined,
    area: aArea(objeto['area']),
    dificultad: aDificultad(objeto['dificultad']),
    grado: aGrado(objeto['grado']),
    texto: typeof objeto['texto'] === 'string' ? objeto['texto'].trim() : undefined,
    preguntas: preguntasCrudas
      .map((p, i) => preguntaDesdeJson(p, i, avisos))
      .filter((p): p is Pregunta => p !== null),
  };
}

// ---------- Texto plano / Markdown ----------
// Los patrones se aplican a la línea ya recortada (trim) y no dejan cuantificadores
// contiguos que se solapen, para evitar backtracking super-lineal.
const CAMPO = /^(?:#+\s*)?(t[ií]tulo|[aá]rea|grado|dificultad|nivel)\s*:(.*)$/i;
const INICIO_TEXTO = /^(?:#+\s*)?(texto|lectura|contenido)\s*:(.*)$/i;
const INICIO_PREGUNTAS = /^(?:#+\s*)?preguntas\s?:?$/i;
const PREGUNTA = /^(?:\d+[.)]\s*)?\[\s*([a-záéíóú]+)\s*\](.+)$/i;
const OPCION = /^(\*)?\s*([a-h])[).](.+)$/i;

function interpretarPreguntas(lineas: string[], avisos: string[]): Pregunta[] {
  const preguntas: Pregunta[] = [];
  let actual: Pregunta | null = null;
  const cerrar = () => {
    if (!actual) {
      return;
    }
    if (actual.tipo !== 'CRITICA' && actual.opciones.length < 2) {
      avisos.push(`La pregunta «${actual.enunciado}» tiene menos de 2 opciones; complétala antes de guardar.`);
    }
    preguntas.push(actual);
    actual = null;
  };

  for (const linea of lineas) {
    const limpia = linea.trim();
    if (!limpia) {
      continue;
    }
    const pregunta = PREGUNTA.exec(limpia);
    if (pregunta) {
      cerrar();
      const tipo = aTipo(pregunta[1]);
      if (!tipo) {
        avisos.push(`Tipo de pregunta desconocido «${pregunta[1]}»; se tomó como literal.`);
      }
      actual = {
        id: 0,
        tipo: tipo ?? 'LITERAL',
        enunciado: pregunta[2].trim(),
        opciones: [],
        respuestaCorrecta: tipo === 'CRITICA' ? null : 0,
      };
      continue;
    }
    const opcion = OPCION.exec(limpia);
    const preguntaActual = actual as Pregunta | null;
    if (opcion && preguntaActual && preguntaActual.tipo !== 'CRITICA') {
      let textoOpcion = opcion[3].trim();
      const marcada = textoOpcion.endsWith('*');
      if (marcada) {
        textoOpcion = textoOpcion.slice(0, -1).trim();
      }
      if (opcion[1] || marcada) {
        preguntaActual.respuestaCorrecta = preguntaActual.opciones.length;
      }
      preguntaActual.opciones.push(textoOpcion);
      continue;
    }
    if (preguntaActual) {
      preguntaActual.enunciado = `${preguntaActual.enunciado} ${limpia}`;
    }
  }
  cerrar();
  return preguntas;
}

function interpretarTexto(contenido: string, nombreArchivo: string, avisos: string[]): LecturaImportada {
  const lineas = contenido.replace(/\r\n?/g, '\n').split('\n');
  const lectura: LecturaImportada = { preguntas: [] };
  const cuerpo: string[] = [];
  let enPreguntas = false;
  let enTexto = false;
  const lineasPreguntas: string[] = [];

  for (const linea of lineas) {
    if (enPreguntas) {
      lineasPreguntas.push(linea);
      continue;
    }
    const limpia = linea.trim();
    if (INICIO_PREGUNTAS.test(limpia) || (PREGUNTA.test(limpia) && cuerpo.some((l) => l.trim()))) {
      enPreguntas = true;
      if (PREGUNTA.test(limpia)) {
        lineasPreguntas.push(linea);
      }
      continue;
    }
    const campo = enTexto ? null : CAMPO.exec(limpia);
    if (campo) {
      const [, nombre, valor] = campo;
      const clave = sinTildes(nombre);
      if (clave === 'titulo') {
        lectura.titulo = valor.trim();
      } else if (clave === 'area') {
        lectura.area = aArea(valor);
        if (!lectura.area) {
          avisos.push(`Área «${valor.trim()}» no reconocida; elige una en el formulario.`);
        }
      } else if (clave === 'grado') {
        lectura.grado = aGrado(valor);
        if (!lectura.grado) {
          avisos.push(`Grado «${valor.trim()}» no reconocido (debe ser de 1 a 5).`);
        }
      } else {
        lectura.dificultad = aDificultad(valor);
        if (!lectura.dificultad) {
          avisos.push(`Dificultad «${valor.trim()}» no reconocida (Básica, Intermedia o Avanzada).`);
        }
      }
      continue;
    }
    const inicioTexto = INICIO_TEXTO.exec(limpia);
    if (inicioTexto && !enTexto) {
      enTexto = true;
      if (inicioTexto[2].trim()) {
        cuerpo.push(inicioTexto[2].trim());
      }
      continue;
    }
    cuerpo.push(linea);
  }

  // Sin "Título:", la primera línea no vacía (o el nombre del archivo) es el título.
  if (!lectura.titulo) {
    const indice = cuerpo.findIndex((l) => l.trim());
    const primera = indice >= 0 ? cuerpo[indice].replace(/^#+\s*/, '').trim() : '';
    const hayMasTexto = cuerpo.slice(indice + 1).some((l) => l.trim());
    if (primera && primera.length <= 120 && hayMasTexto) {
      lectura.titulo = primera;
      cuerpo.splice(indice, 1);
    } else if (nombreArchivo) {
      lectura.titulo = tituloDesdeArchivo(nombreArchivo);
    }
  }

  lectura.texto = cuerpo
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  lectura.preguntas = interpretarPreguntas(lineasPreguntas, avisos);
  return lectura;
}

// ---------- Punto de entrada ----------
/**
 * Interpreta una lectura desde un archivo .json, .txt o .md, o desde texto pegado.
 * Lanza un error si el contenido no se puede usar.
 */
export function interpretarLectura(contenido: string, nombreArchivo = ''): ResultadoImportacion {
  const avisos: string[] = [];
  const limpio = contenido.replace(/^﻿/, '');
  if (!limpio.trim()) {
    throw new Error('El contenido está vacío.');
  }
  const esJson = nombreArchivo.toLowerCase().endsWith('.json') || (!nombreArchivo && /^\s*[[{]/.test(limpio));
  const lectura = esJson ? interpretarJson(limpio, avisos) : interpretarTexto(limpio, nombreArchivo, avisos);

  if (!lectura.texto || lectura.texto.length < 50) {
    avisos.push('El texto de la lectura tiene menos de 50 caracteres; complétalo antes de guardar.');
  }
  if (!lectura.titulo) {
    avisos.push('No se encontró un título; escríbelo en el formulario.');
  }
  if (lectura.preguntas.length === 0) {
    avisos.push('No se encontraron preguntas; agrégalas con los botones de abajo.');
  }
  return { lectura, avisos };
}

export function extensionPermitida(nombre: string): boolean {
  const minuscula = nombre.toLowerCase();
  return EXTENSIONES_IMPORTABLES.some((e) => minuscula.endsWith(e));
}
