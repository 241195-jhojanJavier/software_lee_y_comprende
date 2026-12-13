import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder } from '@angular/forms';
import { Lectura } from '../../services/models/dominio.model';
import { Resultado } from '../../services/models/evaluacion.model';
import { aPregunta, completarOpciones, validarPregunta } from './formulario-lectura.utils';
import {
  calcularNivel,
  calificativo,
  dificultadDelGrupo,
  dificultadPredominante,
  mensajeDeError,
  porcentajeAcierto,
} from './reglas.utils';
import { calcularRetos } from './retos.utils';

describe('reglas.utils', () => {
  it('obtiene mensajes de distintos tipos de error', () => {
    expect(mensajeDeError(new HttpErrorResponse({ status: 404 }))).toContain('no existe');
    expect(mensajeDeError(new Error('falló'))).toBe('falló');
    expect(mensajeDeError('raro')).toBe('Ocurrió un error inesperado.');
  });

  it('calcula el nivel lector y el progreso', () => {
    expect(calcularNivel(0)).toEqual({
      nombre: 'Lector Inicial',
      siguiente: 'Lector en Proceso',
      puntosFaltantes: 100,
      progreso: 0,
    });
    expect(calcularNivel(175).progreso).toBe(50);
    expect(calcularNivel(900)).toEqual(
      expect.objectContaining({ nombre: 'Lector Experto', siguiente: null, progreso: 100 }),
    );
  });

  it('asigna el calificativo de la escala vigesimal', () => {
    expect(calificativo(19).codigo).toBe('AD');
    expect(calificativo(15).codigo).toBe('A');
    expect(calificativo(12).codigo).toBe('B');
    expect(calificativo(8).codigo).toBe('C');
  });

  it('calcula el porcentaje de acierto ignorando pendientes', () => {
    expect(porcentajeAcierto({ tipo: 'LITERAL', correctas: 1, total: 2, pendientes: 0 })).toBe(50);
    expect(porcentajeAcierto({ tipo: 'CRITICA', correctas: 0, total: 1, pendientes: 1 })).toBeNull();
  });

  it('determina la dificultad predominante', () => {
    expect(dificultadPredominante([])).toBe('SIN_DATOS');
    expect(
      dificultadPredominante([
        { tipo: 'LITERAL', correctas: 4, total: 4, pendientes: 0 },
        { tipo: 'INFERENCIAL', correctas: 1, total: 4, pendientes: 0 },
        { tipo: 'CRITICA', correctas: 1, total: 2, pendientes: 0 },
      ]),
    ).toBe('INFERENCIAL');
    expect(
      dificultadPredominante([{ tipo: 'LITERAL', correctas: 4, total: 4, pendientes: 0 }]),
    ).toBe('NINGUNA');
  });

  it('calcula la dificultad más frecuente del grupo', () => {
    expect(dificultadDelGrupo([])).toBe('SIN_DATOS');
    expect(dificultadDelGrupo(['LITERAL', 'INFERENCIAL', 'INFERENCIAL', 'SIN_DATOS'])).toBe('INFERENCIAL');
  });
});

describe('retos.utils', () => {
  const lectura = (id: number, area: Lectura['area'], dificultad: Lectura['dificultad']): Lectura => ({
    id,
    titulo: `L${id}`,
    area,
    dificultad,
    grado: 1,
    texto: '',
    preguntas: [],
  });
  const resultado = (lecturaId: number, nota: number): Resultado => ({
    id: lecturaId,
    lecturaId,
    lecturaTitulo: '',
    estudianteId: 1,
    nota,
    desglose: [],
    retroalimentacion: [],
    puntosGanados: 0,
    insigniasNuevas: [],
    fecha: '',
  });

  it('calcula avance y lectura sugerida de cada reto', () => {
    const catalogo = [
      lectura(1, 'Comunicación', 'BASICA'),
      lectura(2, 'Ciencia y Tecnología', 'AVANZADA'),
      lectura(3, 'Arte y Cultura', 'INTERMEDIA'),
    ];
    const retos = calcularRetos([resultado(1, 19)], catalogo);
    const porCodigo = new Map(retos.map((r) => [r.codigo, r]));
    expect(porCodigo.get('RACHA')?.avance).toBe(1);
    expect(porCodigo.get('EXCELENCIA')?.avance).toBe(1);
    expect(porCodigo.get('EXPLORADOR')?.lecturaSugeridaId).toBe(2);
    expect(porCodigo.get('DESAFIO')?.lecturaSugeridaId).toBe(2);
  });

  it('marca retos completados y sin sugerencia', () => {
    const catalogo = [lectura(1, 'Comunicación', 'AVANZADA')];
    const retos = calcularRetos([resultado(1, 20)], catalogo);
    const desafio = retos.find((r) => r.codigo === 'DESAFIO');
    expect(desafio?.completado).toBe(true);
    expect(desafio?.lecturaSugeridaId).toBeNull();
  });
});

describe('formulario-lectura.utils', () => {
  const fb = new FormBuilder().nonNullable;
  const grupo = (tipo: string, opciones: string[], respuestaCorrecta: number) =>
    fb.group({ tipo: [tipo], opciones: fb.array(opciones), respuestaCorrecta: [respuestaCorrecta] });

  it('valida opciones de preguntas objetivas', () => {
    expect(validarPregunta(grupo('LITERAL', ['a', 'b', '', ''], 1))).toBeNull();
    expect(validarPregunta(grupo('LITERAL', ['a', '', '', ''], 0))).toEqual({ opcionesIncompletas: true });
    expect(validarPregunta(grupo('LITERAL', ['a', 'b', '', ''], 3))).toEqual({ opcionesIncompletas: true });
    expect(validarPregunta(grupo('CRITICA', ['', '', '', ''], 0))).toBeNull();
  });

  it('compacta opciones y reajusta la respuesta correcta', () => {
    const pregunta = aPregunta({
      id: 1,
      tipo: 'LITERAL',
      enunciado: ' ¿Qué? ',
      opciones: ['a', '', 'c', ''],
      respuestaCorrecta: 2,
    });
    expect(pregunta).toEqual({ id: 1, tipo: 'LITERAL', enunciado: '¿Qué?', opciones: ['a', 'c'], respuestaCorrecta: 1 });
    const critica = aPregunta({ id: 2, tipo: 'CRITICA', enunciado: 'Opina', opciones: ['x'], respuestaCorrecta: 0 });
    expect(critica.opciones).toEqual([]);
    expect(critica.respuestaCorrecta).toBeNull();
  });

  it('completa siempre 4 opciones', () => {
    expect(completarOpciones(['a'])).toEqual(['a', '', '', '']);
  });
});
