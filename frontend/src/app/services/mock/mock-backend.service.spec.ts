import { TestBed } from '@angular/core/testing';
import { LecturaGuardar } from '../models/dominio.model';
import { MockBackendService } from './mock-backend.service';
import { calcularNota, retroalimentar } from './reglas-evaluacion';

const NUEVA: LecturaGuardar = {
  titulo: 'Nueva',
  area: 'Comunicación',
  dificultad: 'BASICA',
  grado: 1,
  texto: 'Texto',
  preguntas: [
    { id: 0, tipo: 'LITERAL', enunciado: '¿?', opciones: ['a', 'b'], respuestaCorrecta: 0 },
    { id: 0, tipo: 'CRITICA', enunciado: '¿Opinas?', opciones: [], respuestaCorrecta: null },
  ],
};

describe('MockBackendService', () => {
  let mock: MockBackendService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    mock = TestBed.inject(MockBackendService);
  });

  it('autentica al docente demo y rechaza credenciales inválidas', () => {
    expect(mock.loginDocente({ usuario: 'docente', contrasena: 'docente123' }).rol).toBe('DOCENTE');
    expect(() => mock.loginDocente({ usuario: 'x', contrasena: 'y' })).toThrow();
    expect(mock.loginDocente({ usuario: 'admin', contrasena: 'admin123' }).rol).toBe('ADMINISTRADOR');
  });

  it('autentica estudiantes existentes con su contraseña', () => {
    expect(mock.loginEstudiante({ estudianteId: 1, contrasena: '123456' }).nombre).toBe('Ana Quispe Mamani');
    expect(() => mock.loginEstudiante({ estudianteId: 1, contrasena: 'mal' })).toThrow('Contraseña incorrecta.');
    expect(() => mock.loginEstudiante({ estudianteId: 999, contrasena: '123456' })).toThrow(
      'El estudiante no está registrado.',
    );
  });

  it('ofrece la vista general y el cambio de contraseña al superadministrador', () => {
    const resumen = mock.resumenSistema();
    expect(resumen.estudiantes).toBe(mock.usuariosSistema().filter((u) => u.rol === 'ESTUDIANTE').length);
    expect(resumen.estudiantesPorGrado).toHaveLength(5);
    mock.cambiarContrasena(1, 'nueva123');
    expect(mock.loginEstudiante({ estudianteId: 1, contrasena: 'nueva123' }).rol).toBe('ESTUDIANTE');
    expect(() => mock.sinSoporteDemo()).toThrow('modo demostración');
  });

  it('lista, obtiene y registra estudiantes', () => {
    expect(mock.listarEstudiantes(1).every((e) => e.grado === 1)).toBe(true);
    const nuevo = mock.registrarEstudiante({ nombres: '  Pedro Ruiz ', grado: 3, contrasena: 'pedro123' });
    expect(nuevo.nombres).toBe('Pedro Ruiz');
    expect(mock.obtenerEstudiante(nuevo.id).puntos).toBe(0);
  });

  it('realiza el CRUD de lecturas', () => {
    const creada = mock.crearLectura(NUEVA);
    expect(creada.preguntas.every((p) => p.id > 0)).toBe(true);
    const actualizada = mock.actualizarLectura(creada.id, { ...NUEVA, titulo: 'Editada' });
    expect(mock.obtenerLectura(creada.id).titulo).toBe(actualizada.titulo);
    mock.eliminarLectura(creada.id);
    expect(() => mock.obtenerLectura(creada.id)).toThrow();
    expect(() => mock.actualizarLectura(999, NUEVA)).toThrow('La lectura no existe.');
    expect(mock.listarLecturas().length).toBeGreaterThan(0);
  });

  it('evalúa respuestas, otorga puntos e insignias y registra críticas', () => {
    const lectura = mock.obtenerLectura(3);
    const respuestas = lectura.preguntas.map((p) => ({
      preguntaId: p.id,
      opcion: p.respuestaCorrecta,
      texto: p.tipo === 'CRITICA' ? 'Mi opinión argumentada sobre el texto' : null,
    }));
    expect(() => mock.evaluar({ lecturaId: 1, estudianteId: 4, respuestas })).toThrow('de tu grado');
    const resultado = mock.evaluar({ lecturaId: 3, estudianteId: 4, respuestas });
    expect(resultado.nota).toBe(20);
    expect(resultado.puntosGanados).toBe(120);
    expect(resultado.insigniasNuevas.map((i) => i.codigo)).toContain('NOTA_PERFECTA');
    expect(mock.obtenerResultado(resultado.id).lecturaTitulo).toBe(lectura.titulo);
    expect(mock.historial(4)).toHaveLength(1);
    expect(mock.criticasPendientes().some((c) => c.resultadoId === resultado.id)).toBe(true);
  });

  it('revisa respuestas críticas recalculando la nota', () => {
    const pendiente = mock.criticasPendientes()[0];
    const antes = mock.obtenerResultado(pendiente.resultadoId).nota;
    mock.revisarCritica(pendiente.id, { puntaje: 1, comentario: 'Bien argumentado' });
    const despues = mock.obtenerResultado(pendiente.resultadoId);
    expect(despues.nota).toBeGreaterThanOrEqual(antes);
    expect(despues.retroalimentacion.at(-1)).toContain('Bien argumentado');
    expect(() => mock.revisarCritica(pendiente.id, { puntaje: 1, comentario: '' })).toThrow();
  });

  it('marca lecturas eliminadas en críticas pendientes', () => {
    const pendiente = mock.criticasPendientes()[0];
    mock.eliminarLectura(1);
    const actual = mock.criticasPendientes().find((c) => c.id === pendiente.id);
    expect(actual?.lecturaTitulo).toBe('Lectura eliminada');
  });

  it('genera el seguimiento acumulado por estudiante', () => {
    const registros = mock.seguimiento();
    const sinLecturas = registros.find((r) => r.estudianteId === 4);
    expect(sinLecturas?.lecturasCompletadas).toBe(0);
    expect(sinLecturas?.promedio).toBe(0);
    expect(registros.find((r) => r.estudianteId === 1)?.desglose).toHaveLength(3);
  });

  it('lanza error al pedir un resultado inexistente', () => {
    expect(() => mock.obtenerResultado(999)).toThrow('El resultado no existe.');
  });

  it('persiste los cambios en localStorage', () => {
    mock.registrarEstudiante({ nombres: 'Persistente', grado: 2, contrasena: 'clave123' });
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    const otro = TestBed.inject(MockBackendService);
    expect(otro.listarEstudiantes(2).some((e) => e.nombres === 'Persistente')).toBe(true);
  });

  it('registra lecturas en voz alta calculando el porcentaje en el servidor', () => {
    const envio = { lecturaId: 1, estudianteId: 1, palabrasTotal: 40, correctas: 30, aproximadas: 4, omitidas: 6, duracionSegundos: 30 };
    const registro = mock.registrarLecturaOral(envio);
    expect(registro.precision).toBe(80);
    expect(registro.palabrasPorMinuto).toBe(68);
    expect(registro.lecturaTitulo).toBe('El colibrí y el incendio');
    expect(mock.historialLecturaOral(1)).toHaveLength(2);
    expect(mock.seguimiento().find((r) => r.estudianteId === 1)?.lecturasOrales).toBe(2);
    expect(() => mock.registrarLecturaOral({ ...envio, estudianteId: 4 })).toThrow('de tu grado');
    expect(() => mock.registrarLecturaOral({ ...envio, correctas: 50 })).toThrow('no es válido');
  });
});

describe('reglas de evaluación', () => {
  it('calcula la nota vigesimal sobre preguntas evaluadas', () => {
    expect(calcularNota([])).toBe(0);
    expect(
      calcularNota([
        { tipo: 'LITERAL', correctas: 2, total: 2, pendientes: 0 },
        { tipo: 'CRITICA', correctas: 0, total: 1, pendientes: 1 },
      ]),
    ).toBe(20);
  });

  it('genera retroalimentación de logro, mejora y pendiente', () => {
    const mensajes = retroalimentar([
      { tipo: 'LITERAL', correctas: 2, total: 2, pendientes: 0 },
      { tipo: 'INFERENCIAL', correctas: 0, total: 2, pendientes: 0 },
      { tipo: 'CRITICA', correctas: 0, total: 1, pendientes: 1 },
    ]);
    expect(mensajes[0]).toContain('¡muy bien!');
    expect(mensajes[1]).toContain('practica');
    expect(mensajes[2]).toContain('docente revisará');
  });
});
