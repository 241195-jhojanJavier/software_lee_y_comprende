import { PLANTILLA_IMPORTACION, extensionPermitida, interpretarLectura } from './importar-lectura.utils';

describe('interpretarLectura', () => {
  it('interpreta la plantilla de texto con metadatos, texto y preguntas', () => {
    const { lectura, avisos } = interpretarLectura(PLANTILLA_IMPORTACION, 'plantilla.txt');
    expect(lectura.titulo).toBe('El colibrí y el incendio');
    expect(lectura.area).toBe('Comunicación');
    expect(lectura.grado).toBe(1);
    expect(lectura.dificultad).toBe('BASICA');
    expect(lectura.texto).toContain('gran incendio');
    expect(lectura.texto).not.toContain('Preguntas');
    expect(lectura.preguntas.map((p) => p.tipo)).toEqual(['LITERAL', 'INFERENCIAL', 'CRITICA']);
    expect(lectura.preguntas[0].opciones).toHaveLength(4);
    expect(lectura.preguntas[0].respuestaCorrecta).toBe(1);
    expect(lectura.preguntas[2].respuestaCorrecta).toBeNull();
    expect(avisos).toEqual([]);
  });

  it('usa la primera línea como título cuando el texto no tiene encabezados', () => {
    const { lectura, avisos } = interpretarLectura(
      'La llama viajera\n\nUna llama caminaba por los Andes buscando agua fresca para su familia en el verano.',
    );
    expect(lectura.titulo).toBe('La llama viajera');
    expect(lectura.texto).toMatch(/^Una llama/);
    expect(avisos).toContain('No se encontraron preguntas; agrégalas con los botones de abajo.');
  });

  it('toma el título del nombre del archivo y avisa de datos incompletos', () => {
    const { lectura, avisos } = interpretarLectura(
      'Texto corto.\nPreguntas:\n[inferencial] ¿Qué pasó?\na) Algo\n[raro] ¿Otra?\nb) X *',
      'mi-cuento_nuevo.md',
    );
    expect(lectura.titulo).toBe('Mi cuento nuevo');
    expect(lectura.preguntas[0].tipo).toBe('INFERENCIAL');
    expect(lectura.preguntas[1].tipo).toBe('LITERAL');
    expect(lectura.preguntas[1].respuestaCorrecta).toBe(0);
    expect(avisos.join(' ')).toContain('menos de 50 caracteres');
    expect(avisos.join(' ')).toContain('menos de 2 opciones');
    expect(avisos.join(' ')).toContain('desconocido');
  });

  it('avisa de área, grado y dificultad no reconocidos', () => {
    const { lectura, avisos } = interpretarLectura('Título: X\nÁrea: Música\nGrado: 9\nDificultad: Difícil\nTexto: hola');
    expect(lectura.area).toBeUndefined();
    expect(lectura.grado).toBeUndefined();
    expect(lectura.dificultad).toBeUndefined();
    expect(avisos.filter((a) => a.includes('no reconocid'))).toHaveLength(3);
  });

  it('interpreta un JSON con una o varias lecturas', () => {
    const json = JSON.stringify([
      {
        titulo: 'El sol',
        area: 'ciencia y tecnologia',
        grado: '4',
        dificultad: 'Intermedia',
        texto: 'El sol es una estrella que nos da luz y calor todos los días del año.',
        preguntas: [
          { tipo: 'LITERAL', enunciado: '¿Qué es el sol?', opciones: ['Una estrella', 'Un planeta'], respuestaCorrecta: 0 },
          { tipo: 'CRITICA', enunciado: '¿Por qué es importante?' },
          { tipo: 'X', enunciado: '' },
          { tipo: 'INFERENCIAL', enunciado: '¿Y de noche?', opciones: ['a', 'b'], respuestaCorrecta: 7 },
        ],
      },
      { titulo: 'Otra' },
    ]);
    const { lectura, avisos } = interpretarLectura(json, 'lecturas.json');
    expect(lectura).toMatchObject({ titulo: 'El sol', area: 'Ciencia y Tecnología', grado: 4, dificultad: 'INTERMEDIA' });
    expect(lectura.preguntas).toHaveLength(3);
    expect(lectura.preguntas[2].respuestaCorrecta).toBe(0);
    expect(avisos.join(' ')).toContain('solo la primera');
    expect(avisos.join(' ')).toContain('se omitió');
    expect(interpretarLectura('{"titulo":"Pegado"}').lectura.titulo).toBe('Pegado');
  });

  it('rechaza contenido vacío o JSON inválido', () => {
    expect(() => interpretarLectura('   ')).toThrow('vacío');
    expect(() => interpretarLectura('{ roto', 'a.json')).toThrow('formato válido');
    expect(() => interpretarLectura('42', 'a.json')).toThrow('no contiene una lectura');
  });

  it('valida extensiones', () => {
    expect(extensionPermitida('LECTURA.TXT')).toBe(true);
    expect(extensionPermitida('lectura.docx')).toBe(false);
  });
});
