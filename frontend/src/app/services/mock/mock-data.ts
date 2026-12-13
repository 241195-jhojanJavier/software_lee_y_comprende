import { Estudiante, Insignia, Lectura, Pregunta } from '../models/dominio.model';
import { DesgloseNivel, Resultado, ResultadoLecturaOral } from '../models/evaluacion.model';
import { calcularNota, retroalimentar } from './reglas-evaluacion';

export interface RespuestaCriticaRegistro {
  id: number;
  resultadoId: number;
  estudianteId: number;
  lecturaId: number;
  preguntaId: number;
  texto: string;
  puntaje: number | null;
  comentario: string;
}

export interface BaseDatosSimulada {
  lecturas: Lectura[];
  estudiantes: Estudiante[];
  resultados: Resultado[];
  criticas: RespuestaCriticaRegistro[];
  /** Opcional: bases guardadas antes de existir la lectura en voz alta no lo tienen. */
  lecturasOrales?: ResultadoLecturaOral[];
  /**
   * Solo para el modo demostración sin servidor (datos en el navegador). En el sistema real las
   * contraseñas nunca salen del backend y se guardan como hash BCrypt.
   */
  contrasenas?: Record<number, string>;
}

export const CREDENCIALES_DOCENTE_DEMO = { usuario: 'docente', contrasena: 'docente123' };
export const CREDENCIALES_ADMIN_DEMO = { usuario: 'admin', contrasena: 'admin123' };
/** Contraseña de los estudiantes de demostración. */
export const CONTRASENA_ESTUDIANTE_DEMO = '123456';

export const INSIGNIAS: Readonly<Record<string, Insignia>> = {
  PRIMERA_LECTURA: {
    codigo: 'PRIMERA_LECTURA',
    nombre: 'Primera lectura',
    descripcion: 'Completaste tu primera evaluación.',
    icono: '📖',
  },
  NOTA_PERFECTA: {
    codigo: 'NOTA_PERFECTA',
    nombre: 'Nota perfecta',
    descripcion: 'Obtuviste 20 en una lectura.',
    icono: '🏆',
  },
  LECTOR_CONSTANTE: {
    codigo: 'LECTOR_CONSTANTE',
    nombre: 'Lector constante',
    descripcion: 'Completaste 5 lecturas.',
    icono: '🔥',
  },
  PENSADOR_CRITICO: {
    codigo: 'PENSADOR_CRITICO',
    nombre: 'Pensador crítico',
    descripcion: 'Argumentaste tu opinión en una pregunta crítica.',
    icono: '💡',
  },
};

function objetiva(
  id: number,
  tipo: 'LITERAL' | 'INFERENCIAL',
  enunciado: string,
  opciones: string[],
  respuestaCorrecta: number,
): Pregunta {
  return { id, tipo, enunciado, opciones, respuestaCorrecta };
}

function critica(id: number, enunciado: string): Pregunta {
  return { id, tipo: 'CRITICA', enunciado, opciones: [], respuestaCorrecta: null };
}

const LECTURAS: Lectura[] = [
  {
    id: 1,
    titulo: 'El colibrí y el incendio',
    area: 'Comunicación',
    dificultad: 'BASICA',
    grado: 1,
    texto:
      'Un día se desató un gran incendio en el bosque. Todos los animales huyeron asustados hacia el río. ' +
      'Solo un pequeño colibrí volaba en sentido contrario: llevaba en su pico unas gotas de agua y las dejaba caer sobre las llamas. ' +
      'El jaguar, al verlo, se rio: «¿Crees que con esas gotitas vas a apagar el fuego?». ' +
      'El colibrí respondió sin detenerse: «Sé que no podré solo, pero estoy haciendo mi parte». ' +
      'Avergonzados, los demás animales regresaron y, uniendo sus fuerzas, lograron salvar el bosque.',
    preguntas: [
      objetiva(101, 'LITERAL', '¿Qué llevaba el colibrí en su pico?', ['Semillas', 'Gotas de agua', 'Hojas secas'], 1),
      objetiva(102, 'LITERAL', '¿Qué animal se burló del colibrí?', ['El jaguar', 'El mono', 'El cóndor'], 0),
      objetiva(
        103,
        'INFERENCIAL',
        '¿Por qué los animales regresaron al bosque?',
        ['Porque el fuego se apagó solo', 'Porque el colibrí los inspiró', 'Porque tenían hambre'],
        1,
      ),
      critica(104, '¿Qué opinas de la actitud del colibrí? ¿Cómo puedes «hacer tu parte» en tu comunidad?'),
    ],
  },
  {
    id: 2,
    titulo: 'El agua que bebemos',
    area: 'Ciencia y Tecnología',
    dificultad: 'BASICA',
    grado: 1,
    texto:
      'El agua dulce representa una pequeña parte de toda el agua del planeta; la mayor parte está en los océanos y es salada. ' +
      'En nuestro país, muchas ciudades obtienen el agua de los ríos que bajan de los Andes, alimentados por lluvias y glaciares. ' +
      'Antes de llegar a nuestras casas, el agua pasa por una planta de tratamiento donde se eliminan la tierra y los microbios. ' +
      'Cerrar el caño mientras nos cepillamos y reparar las fugas son acciones sencillas que ayudan a cuidar este recurso.',
    preguntas: [
      objetiva(201, 'LITERAL', '¿Dónde se encuentra la mayor parte del agua del planeta?', ['En los ríos', 'En los glaciares', 'En los océanos'], 2),
      objetiva(202, 'LITERAL', '¿Qué se elimina en la planta de tratamiento?', ['Tierra y microbios', 'Sal y azúcar', 'Peces y algas'], 0),
      objetiva(
        203,
        'INFERENCIAL',
        'Si los glaciares desaparecieran, ¿qué podría pasar en las ciudades?',
        ['Tendrían más agua', 'Tendrían menos agua dulce', 'No cambiaría nada'],
        1,
      ),
      critica(204, '¿Crees que en tu casa se cuida el agua? Propón dos acciones concretas.'),
    ],
  },
  {
    id: 3,
    titulo: 'Micaela Bastidas, estratega de la libertad',
    area: 'Personal Social',
    dificultad: 'INTERMEDIA',
    grado: 2,
    texto:
      'Micaela Bastidas Puyucahua nació en 1744 en Tamburco, Apurímac. Junto a Túpac Amaru II participó en la gran rebelión de 1780 contra los abusos coloniales. ' +
      'No solo acompañó el movimiento: organizó la logística, consiguió víveres y armas, envió cartas a los jefes rebeldes y tomó decisiones cuando su esposo estaba en campaña. ' +
      'Muchos historiadores sostienen que, si se hubieran seguido sus consejos de avanzar rápidamente hacia el Cusco, la historia podría haber sido distinta. ' +
      'Fue capturada y ejecutada en 1781, pero su valentía la convirtió en un símbolo de la lucha por la justicia y del liderazgo de la mujer peruana.',
    preguntas: [
      objetiva(301, 'LITERAL', '¿En qué año comenzó la rebelión en la que participó Micaela Bastidas?', ['1744', '1780', '1821'], 1),
      objetiva(302, 'LITERAL', '¿Cuál de estas tareas realizó Micaela?', ['Organizar víveres y armas', 'Escribir libros de historia', 'Gobernar el virreinato'], 0),
      objetiva(
        303,
        'INFERENCIAL',
        '¿Qué sugiere el texto sobre los consejos de Micaela?',
        ['Eran poco importantes', 'Eran estratégicos y acertados', 'Nadie los escuchaba nunca'],
        1,
      ),
      critica(304, '¿Por qué crees que nuestra institución educativa lleva su nombre? Argumenta tu respuesta.'),
    ],
  },
  {
    id: 4,
    titulo: 'Los textiles de Paracas',
    area: 'Arte y Cultura',
    dificultad: 'BASICA',
    grado: 2,
    texto:
      'Hace más de dos mil años, en la costa sur del Perú, la cultura Paracas elaboró mantos de una belleza extraordinaria. ' +
      'Usaban lana de camélidos y algodón, teñidos con tintes naturales obtenidos de plantas, minerales e insectos como la cochinilla. ' +
      'En los mantos aparecen figuras de aves, felinos y seres que parecen volar. ' +
      'Gracias al clima seco del desierto, muchos de estos tejidos se conservaron en tumbas y hoy los admiramos en museos de todo el mundo.',
    preguntas: [
      objetiva(401, 'LITERAL', '¿Qué insecto se usaba para obtener tinte?', ['La abeja', 'La cochinilla', 'La hormiga'], 1),
      objetiva(402, 'LITERAL', '¿Qué materiales usaban para tejer?', ['Lana y algodón', 'Seda y nailon', 'Cuero y papel'], 0),
      objetiva(
        403,
        'INFERENCIAL',
        '¿Por qué los tejidos se conservaron tanto tiempo?',
        ['Porque eran de plástico', 'Porque el clima seco los protegió', 'Porque nadie los encontró'],
        1,
      ),
      critica(404, '¿Es importante conservar el arte de nuestros antepasados? Explica por qué.'),
    ],
  },
  {
    id: 5,
    titulo: 'La papa: un tesoro andino',
    area: 'Ciencia y Tecnología',
    dificultad: 'INTERMEDIA',
    grado: 3,
    texto:
      'La papa fue domesticada hace unos ocho mil años en los alrededores del lago Titicaca. Hoy el Perú conserva más de tres mil variedades nativas. ' +
      'Los agricultores andinos desarrollaron técnicas como el chuño: congelan las papas durante las noches heladas y las secan al sol, logrando conservarlas por años. ' +
      'En el siglo XVI la papa llegó a Europa y, con el tiempo, ayudó a combatir hambrunas. ' +
      'Los científicos estudian las variedades nativas porque algunas resisten heladas, sequías y plagas, cualidades valiosas ante el cambio climático.',
    preguntas: [
      objetiva(501, 'LITERAL', '¿Cerca de qué lugar fue domesticada la papa?', ['El lago Titicaca', 'El río Amazonas', 'El desierto de Nazca'], 0),
      objetiva(502, 'LITERAL', '¿Cómo se elabora el chuño?', ['Hirviéndola en agua', 'Congelándola y secándola al sol', 'Enterrándola en arena'], 1),
      objetiva(
        503,
        'INFERENCIAL',
        '¿Por qué las variedades nativas pueden ser importantes en el futuro?',
        ['Porque son más dulces', 'Porque resisten condiciones difíciles del clima', 'Porque son más grandes'],
        1,
      ),
      critica(504, '¿Qué harías para que más jóvenes valoren los alimentos andinos? Justifica.'),
    ],
  },
  {
    id: 6,
    titulo: 'Redes sociales: ¿puentes o muros?',
    area: 'Comunicación',
    dificultad: 'AVANZADA',
    grado: 3,
    texto:
      'Las redes sociales nos permiten conversar con familiares lejanos, aprender y compartir ideas en segundos. Sin embargo, también presentan riesgos. ' +
      'Los algoritmos tienden a mostrarnos contenido parecido al que ya nos gusta, lo que puede encerrarnos en una «burbuja» de opiniones iguales. ' +
      'Además, las noticias falsas se difunden más rápido que las verdaderas porque suelen apelar a emociones intensas. ' +
      'Por eso, antes de compartir, conviene verificar la fuente, contrastar con otros medios y preguntarnos a quién beneficia ese mensaje.',
    preguntas: [
      objetiva(601, 'LITERAL', 'Según el texto, ¿por qué las noticias falsas se difunden rápido?', ['Porque son cortas', 'Porque apelan a emociones intensas', 'Porque son gratuitas'], 1),
      objetiva(602, 'LITERAL', '¿Qué recomienda el texto antes de compartir?', ['Verificar la fuente', 'Compartir de inmediato', 'Borrar la aplicación'], 0),
      objetiva(
        603,
        'INFERENCIAL',
        '¿Qué significa estar en una «burbuja» de opiniones?',
        ['Tener muchos seguidores', 'Ver solo ideas parecidas a las propias', 'Usar internet sin conexión'],
        1,
      ),
      critica(604, '¿Las redes sociales son más puentes o más muros? Defiende tu postura con un ejemplo.'),
    ],
  },
  {
    id: 7,
    titulo: 'El cóndor y el equilibrio de los Andes',
    area: 'Ciencia y Tecnología',
    dificultad: 'INTERMEDIA',
    grado: 4,
    texto:
      'El cóndor andino es una de las aves voladoras más grandes del mundo: sus alas extendidas superan los tres metros. ' +
      'Se alimenta principalmente de animales muertos, por lo que cumple una función de limpieza que evita la propagación de enfermedades. ' +
      'Planea aprovechando las corrientes de aire caliente, lo que le permite recorrer grandes distancias gastando muy poca energía. ' +
      'Sin embargo, el envenenamiento, la caza y la pérdida de hábitat han reducido su población, y hoy se encuentra en peligro.',
    preguntas: [
      objetiva(701, 'LITERAL', '¿Cuánto pueden medir las alas extendidas del cóndor?', ['Un metro', 'Más de tres metros', 'Medio metro'], 1),
      objetiva(702, 'LITERAL', '¿De qué se alimenta principalmente?', ['De frutas', 'De peces vivos', 'De animales muertos'], 2),
      objetiva(
        703,
        'INFERENCIAL',
        'Si el cóndor desapareciera, ¿qué podría ocurrir?',
        ['Aumentarían las enfermedades por restos sin limpiar', 'Habría más lluvias', 'Crecerían más plantas'],
        0,
      ),
      critica(704, '¿Qué responsabilidad tenemos los ciudadanos en la protección del cóndor? Argumenta.'),
    ],
  },
  {
    id: 8,
    titulo: 'Los caminos del Qhapaq Ñan',
    area: 'Personal Social',
    dificultad: 'AVANZADA',
    grado: 4,
    texto:
      'El Qhapaq Ñan fue una red de caminos de más de treinta mil kilómetros que unía territorios de los actuales Perú, Ecuador, Bolivia, Chile, Argentina y Colombia. ' +
      'Los chasquis, mensajeros entrenados, recorrían los caminos por relevos, transmitiendo mensajes y quipus con gran rapidez. ' +
      'A lo largo de la ruta existían tambos, depósitos donde se guardaban alimentos, ropa y armas para los viajeros y el ejército. ' +
      'En 2014 la UNESCO lo declaró Patrimonio Mundial, reconociendo la ingeniería y la organización social que lo hicieron posible.',
    preguntas: [
      objetiva(801, 'LITERAL', '¿Qué eran los tambos?', ['Templos religiosos', 'Depósitos a lo largo de la ruta', 'Puentes colgantes'], 1),
      objetiva(802, 'LITERAL', '¿Quiénes transmitían los mensajes?', ['Los chasquis', 'Los curacas', 'Los amautas'], 0),
      objetiva(
        803,
        'INFERENCIAL',
        '¿Qué nos dice el sistema de relevos sobre la organización inca?',
        ['Que era desordenada', 'Que estaba muy bien planificada', 'Que no tenía comunicación'],
        1,
      ),
      critica(804, '¿Qué podríamos aprender hoy de la organización del Qhapaq Ñan para mejorar nuestras carreteras o comunicaciones?'),
    ],
  },
  {
    id: 9,
    titulo: 'Inteligencia artificial en el aula',
    area: 'Ciencia y Tecnología',
    dificultad: 'AVANZADA',
    grado: 5,
    texto:
      'La inteligencia artificial (IA) son programas capaces de reconocer patrones en grandes cantidades de datos para realizar tareas como traducir, resumir o responder preguntas. ' +
      'En educación, puede ayudar a explicar un tema de distintas formas o a practicar ejercicios con retroalimentación inmediata. ' +
      'No obstante, la IA puede equivocarse con seguridad aparente y reproducir sesgos presentes en los datos con que fue entrenada. ' +
      'Por ello, los especialistas recomiendan usarla como apoyo, no como reemplazo del pensamiento propio, y siempre verificar la información.',
    preguntas: [
      objetiva(901, 'LITERAL', 'Según el texto, ¿qué hace la IA para realizar tareas?', ['Reconoce patrones en datos', 'Lee la mente', 'Copia libros completos'], 0),
      objetiva(902, 'LITERAL', '¿Qué riesgo de la IA menciona el texto?', ['Que es muy lenta', 'Que puede reproducir sesgos', 'Que no funciona sin luz solar'], 1),
      objetiva(
        903,
        'INFERENCIAL',
        '¿Qué quiere decir «equivocarse con seguridad aparente»?',
        ['Que nunca se equivoca', 'Que puede dar respuestas erradas como si fueran ciertas', 'Que protege los datos'],
        1,
      ),
      critica(904, '¿Debería permitirse el uso de IA en las tareas escolares? Plantea tu postura y dos argumentos.'),
    ],
  },
  {
    id: 10,
    titulo: 'La voz de los poetas: César Vallejo',
    area: 'Comunicación',
    dificultad: 'INTERMEDIA',
    grado: 5,
    texto:
      'César Vallejo nació en Santiago de Chuco, La Libertad, en 1892, y es considerado uno de los poetas más innovadores en lengua castellana. ' +
      'En «Los heraldos negros» expresa el dolor humano ante golpes de la vida que no comprendemos. ' +
      'En «Trilce» rompió las reglas tradicionales del lenguaje, inventando palabras y estructuras nuevas. ' +
      'Vivió gran parte de su vida en Europa, donde escribió poemas solidarios con los pueblos que sufrían la guerra. Su obra nos invita a mirar con empatía el sufrimiento ajeno.',
    preguntas: [
      objetiva(1001, 'LITERAL', '¿Dónde nació César Vallejo?', ['Lima', 'Santiago de Chuco', 'Arequipa'], 1),
      objetiva(1002, 'LITERAL', '¿En qué obra rompió las reglas tradicionales del lenguaje?', ['Trilce', 'Los heraldos negros', 'Poemas humanos'], 0),
      objetiva(
        1003,
        'INFERENCIAL',
        '¿Qué rasgo personal de Vallejo se deduce de sus poemas sobre la guerra?',
        ['La indiferencia', 'La solidaridad', 'El humor'],
        1,
      ),
      critica(1004, '¿Por qué crees que la poesía puede ayudarnos a ser más empáticos? Fundamenta.'),
    ],
  },
];

const ESTUDIANTES: Estudiante[] = [
  { id: 1, nombres: 'Ana Quispe Mamani', grado: 1, puntos: 85, insignias: [INSIGNIAS['PRIMERA_LECTURA']] },
  { id: 2, nombres: 'Luis Huamán Torres', grado: 1, puntos: 40, insignias: [INSIGNIAS['PRIMERA_LECTURA']] },
  { id: 3, nombres: 'Rosa Condori Apaza', grado: 2, puntos: 100, insignias: [INSIGNIAS['PRIMERA_LECTURA'], INSIGNIAS['NOTA_PERFECTA']] },
  { id: 4, nombres: 'Jorge Mendoza Ccori', grado: 2, puntos: 0, insignias: [] },
  { id: 5, nombres: 'Valeria Ríos Paredes', grado: 3, puntos: 70, insignias: [INSIGNIAS['PRIMERA_LECTURA']] },
  { id: 6, nombres: 'Diego Ramos Chávez', grado: 4, puntos: 55, insignias: [INSIGNIAS['PRIMERA_LECTURA']] },
  { id: 7, nombres: 'Camila Flores Yupanqui', grado: 5, puntos: 90, insignias: [INSIGNIAS['PRIMERA_LECTURA']] },
];

function resultadoSemilla(
  id: number,
  estudianteId: number,
  lectura: Lectura,
  aciertos: [number, number],
  pendiente: boolean,
): Resultado {
  const desglose: DesgloseNivel[] = [
    { tipo: 'LITERAL', correctas: aciertos[0], total: 2, pendientes: 0 },
    { tipo: 'INFERENCIAL', correctas: aciertos[1], total: 1, pendientes: 0 },
    { tipo: 'CRITICA', correctas: pendiente ? 0 : 1, total: 1, pendientes: pendiente ? 1 : 0 },
  ];
  const nota = calcularNota(desglose);
  return {
    id,
    lecturaId: lectura.id,
    lecturaTitulo: lectura.titulo,
    estudianteId,
    nota,
    desglose,
    retroalimentacion: retroalimentar(desglose),
    puntosGanados: nota * 5,
    insigniasNuevas: [],
    fecha: '2026-11-18T10:00:00.000Z',
  };
}

/** conteo: [palabras del texto, correctas, aproximadas]. */
function lecturaOralSemilla(
  id: number,
  estudianteId: number,
  lectura: Lectura,
  [palabrasTotal, correctas, aproximadas]: [number, number, number],
  duracionSegundos: number,
  diasAtras: number,
): ResultadoLecturaOral {
  const precision = Math.round(((correctas + aproximadas * 0.5) / palabrasTotal) * 1000) / 10;
  return {
    id,
    lecturaId: lectura.id,
    lecturaTitulo: lectura.titulo,
    estudianteId,
    palabrasTotal,
    correctas,
    aproximadas,
    omitidas: palabrasTotal - correctas - aproximadas,
    duracionSegundos,
    precision,
    palabrasPorMinuto: Math.round(((correctas + aproximadas) / duracionSegundos) * 60),
    fecha: new Date(Date.now() - diasAtras * 86_400_000).toISOString(),
  };
}

export function crearBaseDatosInicial(): BaseDatosSimulada {
  const lecturas = structuredClone(LECTURAS);
  const lectura = (id: number): Lectura => lecturas[id - 1];
  return {
    lecturas,
    estudiantes: structuredClone(ESTUDIANTES),
    resultados: [
      resultadoSemilla(1, 1, lectura(1), [2, 0], true),
      resultadoSemilla(2, 2, lectura(2), [1, 0], false),
      resultadoSemilla(3, 3, lectura(3), [2, 1], false),
      resultadoSemilla(4, 5, lectura(5), [1, 1], true),
      resultadoSemilla(5, 6, lectura(7), [2, 0], false),
      resultadoSemilla(6, 7, lectura(9), [1, 1], true),
    ],
    lecturasOrales: [
      lecturaOralSemilla(1, 1, lectura(1), [52, 46, 4], 75, 3),
      lecturaOralSemilla(2, 2, lectura(2), [48, 30, 10], 95, 5),
      lecturaOralSemilla(3, 3, lectura(3), [60, 57, 2], 70, 2),
    ],
    criticas: [
      { id: 1, resultadoId: 1, estudianteId: 1, lecturaId: 1, preguntaId: 104, texto: 'Me parece valiente porque aunque era pequeño no se rindió. Yo puedo ayudar recogiendo la basura de mi barrio.', puntaje: null, comentario: '' },
      { id: 2, resultadoId: 4, estudianteId: 5, lecturaId: 5, preguntaId: 504, texto: 'Haría una feria en el colegio con platos de papa nativa para que prueben y conozcan sus nombres.', puntaje: null, comentario: '' },
      { id: 3, resultadoId: 6, estudianteId: 7, lecturaId: 9, preguntaId: 904, texto: 'Sí, pero solo para revisar ideas, porque si copiamos todo no aprendemos y la IA se puede equivocar.', puntaje: null, comentario: '' },
    ],
  };
}
