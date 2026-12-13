import { Injectable, inject } from '@angular/core';
import { AlmacenamientoService } from '../core/almacenamiento.service';
import {
  CredencialesDocente,
  Estudiante,
  EstudianteRegistro,
  Grado,
  Insignia,
  Lectura,
  LecturaGuardar,
  LoginEstudiante,
  ResumenSistema,
  Sesion,
  TIPOS_PREGUNTA,
  UsuarioSistema,
} from '../models/dominio.model';
import {
  DesgloseNivel,
  EnvioLecturaOral,
  EnvioRespuestas,
  RegistroSeguimiento,
  RespuestaCriticaPendiente,
  RespuestaPregunta,
  Resultado,
  ResultadoLecturaOral,
  RevisionCritica,
  DificultadBd,
  FiltroReporte,
  ReporteResumen,
} from '../models/evaluacion.model';
import {
  BaseDatosSimulada,
  CONTRASENA_ESTUDIANTE_DEMO,
  CREDENCIALES_ADMIN_DEMO,
  CREDENCIALES_DOCENTE_DEMO,
  INSIGNIAS,
  crearBaseDatosInicial,
} from './mock-data';
import { calcularNota, retroalimentar } from './reglas-evaluacion';

const CLAVE_BD = 'lyc-mock-bd';
const PUNTOS_POR_NOTA = 5;
const BONO_NOTA_PERFECTA = 20;

function siguienteId(items: readonly { id: number }[]): number {
  return items.reduce((max, item) => Math.max(max, item.id), 0) + 1;
}

/** Simula el backend REST en memoria (persistido en localStorage). */
@Injectable({ providedIn: 'root' })
export class MockBackendService {
  private readonly almacenamiento = inject(AlmacenamientoService);
  private readonly bd: BaseDatosSimulada =
    this.almacenamiento.leer<BaseDatosSimulada>(CLAVE_BD) ?? crearBaseDatosInicial();

  // ---------- Autenticación ----------
  loginDocente(credenciales: CredencialesDocente): Sesion {
    const coincide = (demo: CredencialesDocente): boolean =>
      credenciales.usuario === demo.usuario && credenciales.contrasena === demo.contrasena;
    if (coincide(CREDENCIALES_ADMIN_DEMO)) {
      return { token: 'mock-token-admin', rol: 'ADMINISTRADOR', nombre: 'Superadministrador', usuarioId: 0 };
    }
    if (!coincide(CREDENCIALES_DOCENTE_DEMO)) {
      throw new Error('Usuario o contraseña incorrectos.');
    }
    return {
      token: 'mock-token-docente',
      rol: 'DOCENTE',
      nombre: 'Docente de Comunicación',
      usuarioId: 1,
      grado: credenciales.grado,
    };
  }

  loginEstudiante(login: LoginEstudiante): Sesion {
    const estudiante = this.buscarEstudiante(login.estudianteId);
    if (login.contrasena !== this.contrasenaDe(estudiante.id)) {
      throw new Error('Contraseña incorrecta.');
    }
    return {
      token: `mock-token-estudiante-${estudiante.id}`,
      rol: 'ESTUDIANTE',
      nombre: estudiante.nombres,
      usuarioId: estudiante.id,
    };
  }

  // ---------- Estudiantes ----------
  listarEstudiantes(grado: Grado): Estudiante[] {
    return structuredClone(this.bd.estudiantes.filter((e) => e.grado === grado));
  }

  obtenerEstudiante(id: number): Estudiante {
    return structuredClone(this.buscarEstudiante(id));
  }

  registrarEstudiante(registro: EstudianteRegistro): Estudiante {
    const estudiante: Estudiante = {
      id: siguienteId(this.bd.estudiantes),
      nombres: registro.nombres.trim(),
      grado: registro.grado,
      puntos: 0,
      insignias: [],
    };
    this.bd.estudiantes.push(estudiante);
    this.bd.contrasenas = { ...this.bd.contrasenas, [estudiante.id]: registro.contrasena };
    this.persistir();
    return structuredClone(estudiante);
  }

  // ---------- Lecturas ----------
  listarLecturas(): Lectura[] {
    return structuredClone(this.bd.lecturas);
  }

  obtenerLectura(id: number): Lectura {
    return structuredClone(this.buscarLectura(id));
  }

  crearLectura(datos: LecturaGuardar): Lectura {
    const lectura: Lectura = { ...structuredClone(datos), id: siguienteId(this.bd.lecturas) };
    lectura.preguntas = this.asignarIdsPreguntas(lectura.preguntas);
    this.bd.lecturas.push(lectura);
    this.persistir();
    return structuredClone(lectura);
  }

  actualizarLectura(id: number, datos: LecturaGuardar): Lectura {
    const indice = this.bd.lecturas.findIndex((l) => l.id === id);
    if (indice < 0) {
      throw new Error('La lectura no existe.');
    }
    const lectura: Lectura = { ...structuredClone(datos), id };
    lectura.preguntas = this.asignarIdsPreguntas(lectura.preguntas);
    this.bd.lecturas[indice] = lectura;
    this.persistir();
    return structuredClone(lectura);
  }

  eliminarLectura(id: number): void {
    this.bd.lecturas = this.bd.lecturas.filter((l) => l.id !== id);
    this.persistir();
  }

  // ---------- Evaluaciones ----------
  evaluar(envio: EnvioRespuestas): Resultado {
    const lectura = this.buscarLectura(envio.lecturaId);
    const estudiante = this.buscarEstudiante(envio.estudianteId);
    if (estudiante.grado !== lectura.grado) {
      throw new Error('Solo puedes resolver lecturas de tu grado.');
    }
    const desglose = this.desglosar(lectura, envio.respuestas);
    const nota = calcularNota(desglose);
    const resultado: Resultado = {
      id: siguienteId(this.bd.resultados),
      lecturaId: lectura.id,
      lecturaTitulo: lectura.titulo,
      estudianteId: estudiante.id,
      nota,
      desglose,
      retroalimentacion: retroalimentar(desglose),
      puntosGanados: nota * PUNTOS_POR_NOTA + (nota === 20 ? BONO_NOTA_PERFECTA : 0),
      insigniasNuevas: [],
      fecha: new Date().toISOString(),
    };
    this.bd.resultados.push(resultado);
    this.registrarCriticas(resultado, lectura, envio.respuestas);
    resultado.insigniasNuevas = this.otorgarInsignias(estudiante, resultado);
    estudiante.puntos += resultado.puntosGanados;
    this.persistir();
    return structuredClone(resultado);
  }

  obtenerResultado(id: number): Resultado {
    const resultado = this.bd.resultados.find((r) => r.id === id);
    if (!resultado) {
      throw new Error('El resultado no existe.');
    }
    return structuredClone(resultado);
  }

  historial(estudianteId: number): Resultado[] {
    return structuredClone(this.bd.resultados.filter((r) => r.estudianteId === estudianteId));
  }

  criticasPendientes(): RespuestaCriticaPendiente[] {
    return this.bd.criticas
      .filter((c) => c.puntaje === null)
      .map((c) => {
        const estudiante = this.buscarEstudiante(c.estudianteId);
        const lectura = this.bd.lecturas.find((l) => l.id === c.lecturaId);
        const pregunta = lectura?.preguntas.find((p) => p.id === c.preguntaId);
        return {
          id: c.id,
          resultadoId: c.resultadoId,
          estudianteNombre: estudiante.nombres,
          grado: estudiante.grado,
          lecturaTitulo: lectura?.titulo ?? 'Lectura eliminada',
          enunciado: pregunta?.enunciado ?? '',
          texto: c.texto,
        };
      });
  }

  revisarCritica(id: number, revision: RevisionCritica): void {
    const critica = this.bd.criticas.find((c) => c.id === id);
    if (!critica || critica.puntaje !== null) {
      throw new Error('La respuesta ya fue revisada o no existe.');
    }
    critica.puntaje = revision.puntaje;
    critica.comentario = revision.comentario;
    const resultado = this.bd.resultados.find((r) => r.id === critica.resultadoId);
    if (resultado) {
      this.aplicarRevision(resultado, revision);
    }
    this.persistir();
  }

  // ---------- Lectura en voz alta ----------
  registrarLecturaOral(envio: EnvioLecturaOral): ResultadoLecturaOral {
    const lectura = this.buscarLectura(envio.lecturaId);
    const estudiante = this.buscarEstudiante(envio.estudianteId);
    if (estudiante.grado !== lectura.grado) {
      throw new Error('Solo puedes leer en voz alta lecturas de tu grado.');
    }
    const { palabrasTotal, correctas, aproximadas } = envio;
    if (palabrasTotal <= 0 || correctas < 0 || aproximadas < 0 || correctas + aproximadas > palabrasTotal) {
      throw new Error('El conteo de palabras no es válido.');
    }
    const lista = (this.bd.lecturasOrales ??= []);
    const duracion = Math.max(1, Math.round(envio.duracionSegundos));
    const registro: ResultadoLecturaOral = {
      ...envio,
      id: siguienteId(lista),
      lecturaTitulo: lectura.titulo,
      omitidas: palabrasTotal - correctas - aproximadas,
      duracionSegundos: duracion,
      precision: Math.round(((correctas + aproximadas * 0.5) / palabrasTotal) * 1000) / 10,
      palabrasPorMinuto: Math.round(((correctas + aproximadas) / duracion) * 60),
      fecha: new Date().toISOString(),
    };
    lista.push(registro);
    this.persistir();
    return structuredClone(registro);
  }

  historialLecturaOral(estudianteId: number): ResultadoLecturaOral[] {
    return structuredClone((this.bd.lecturasOrales ?? []).filter((r) => r.estudianteId === estudianteId));
  }

  seguimiento(): RegistroSeguimiento[] {
    return this.bd.estudiantes.map((e) => {
      const orales = (this.bd.lecturasOrales ?? []).filter((r) => r.estudianteId === e.id);
      const resultados = this.bd.resultados.filter((r) => r.estudianteId === e.id);
      const promedio = resultados.length
        ? resultados.reduce((s, r) => s + r.nota, 0) / resultados.length
        : 0;
      return {
        estudianteId: e.id,
        estudianteNombre: e.nombres,
        grado: e.grado,
        lecturasCompletadas: resultados.length,
        promedio: Math.round(promedio * 10) / 10,
        desglose: this.acumularDesglose(resultados),
        lecturasOrales: orales.length,
        precisionOral: orales.length
          ? Math.round((orales.reduce((s, r) => s + r.precision, 0) / orales.length) * 10) / 10
          : null,
      };
    });
  }

  /** Versión simulada de GET /api/reportes (mismos filtros que la consulta Criteria del backend). */
  reporte(filtro: FiltroReporte): ReporteResumen {
    const gradoDe = new Map(this.bd.estudiantes.map((e) => [e.id, e.grado]));
    const evaluaciones = this.bd.resultados.filter(
      (r) =>
        (!filtro.grado || gradoDe.get(r.estudianteId) === filtro.grado) &&
        (!filtro.lecturaId || r.lecturaId === filtro.lecturaId) &&
        (!filtro.estudianteId || r.estudianteId === filtro.estudianteId),
    );
    const promedio = evaluaciones.length
      ? evaluaciones.reduce((s, r) => s + r.nota, 0) / evaluaciones.length
      : 0;
    const aBd: Record<string, DificultadBd> = { BASICA: 'BAJA', INTERMEDIA: 'MEDIA', AVANZADA: 'ALTA' };
    const conteo: Record<DificultadBd, number> = { BAJA: 0, MEDIA: 0, ALTA: 0 };
    this.bd.lecturas
      .filter((l) => !filtro.grado || l.grado === filtro.grado)
      .forEach((l) => conteo[aBd[l.dificultad]]++);
    const mayor = (Object.entries(conteo) as [DificultadBd, number][])
      .filter(([, n]) => n > 0)
      .sort((a, b) => b[1] - a[1])[0];
    return {
      grado: filtro.grado ?? null,
      totalEvaluaciones: evaluaciones.length,
      evaluacionesPendientes: evaluaciones.filter((r) => r.desglose.some((d) => d.pendientes > 0)).length,
      promedioVigesimal: Math.round(promedio * 100) / 100,
      dificultadPredominante: mayor ? mayor[0] : null,
      lecturasPorDificultad: conteo,
    };
  }

  // ---------- Superadministrador ----------
  resumenSistema(): ResumenSistema {
    const notas = this.bd.resultados.map((r) => r.nota);
    const promedio = notas.length ? notas.reduce((s, n) => s + n, 0) / notas.length : 0;
    return {
      estudiantes: this.bd.estudiantes.length,
      docentes: 1,
      lecturas: this.bd.lecturas.length,
      evaluaciones: this.bd.resultados.length,
      evaluacionesPendientes: new Set(
        this.bd.criticas.filter((c) => c.puntaje === null).map((c) => c.resultadoId),
      ).size,
      promedioGeneral: Math.round(promedio * 10) / 10,
      estudiantesPorGrado: ([1, 2, 3, 4, 5] as const).map((grado) => ({
        grado,
        estudiantes: this.bd.estudiantes.filter((e) => e.grado === grado).length,
      })),
    };
  }

  usuariosSistema(): UsuarioSistema[] {
    const base = { activo: true, puntos: 0, evaluaciones: 0, fechaCreacion: null, grado: null };
    return [
      { ...base, id: 0, usuario: CREDENCIALES_ADMIN_DEMO.usuario, nombre: 'Superadministrador', rol: 'ADMINISTRADOR' },
      { ...base, id: -1, usuario: CREDENCIALES_DOCENTE_DEMO.usuario, nombre: 'Docente de Comunicación', rol: 'DOCENTE' },
      ...this.bd.estudiantes.map((e) => ({
        ...base,
        id: e.id,
        usuario: `estudiante-${e.id}`,
        nombre: e.nombres,
        rol: 'ESTUDIANTE' as const,
        grado: e.grado,
        puntos: e.puntos,
        evaluaciones: this.bd.resultados.filter((r) => r.estudianteId === e.id).length,
      })),
    ];
  }

  cambiarContrasena(id: number, contrasena: string): void {
    this.buscarEstudiante(id);
    this.bd.contrasenas = { ...this.bd.contrasenas, [id]: contrasena };
    this.persistir();
  }

  sinSoporteDemo<T>(): T {
    throw new Error('Esta acción necesita el servidor; no está disponible en modo demostración.');
  }

  // ---------- Privados ----------
  private contrasenaDe(estudianteId: number): string {
    return this.bd.contrasenas?.[estudianteId] ?? CONTRASENA_ESTUDIANTE_DEMO;
  }

  private desglosar(lectura: Lectura, respuestas: readonly RespuestaPregunta[]): DesgloseNivel[] {
    return TIPOS_PREGUNTA.map((tipo) => {
      const preguntas = lectura.preguntas.filter((p) => p.tipo === tipo);
      if (tipo === 'CRITICA') {
        return { tipo, correctas: 0, total: preguntas.length, pendientes: preguntas.length };
      }
      const correctas = preguntas.filter(
        (p) => respuestas.find((r) => r.preguntaId === p.id)?.opcion === p.respuestaCorrecta,
      ).length;
      return { tipo, correctas, total: preguntas.length, pendientes: 0 };
    }).filter((d) => d.total > 0);
  }

  private registrarCriticas(
    resultado: Resultado,
    lectura: Lectura,
    respuestas: readonly RespuestaPregunta[],
  ): void {
    lectura.preguntas
      .filter((p) => p.tipo === 'CRITICA')
      .forEach((p) => {
        this.bd.criticas.push({
          id: siguienteId(this.bd.criticas),
          resultadoId: resultado.id,
          estudianteId: resultado.estudianteId,
          lecturaId: lectura.id,
          preguntaId: p.id,
          texto: respuestas.find((r) => r.preguntaId === p.id)?.texto ?? '',
          puntaje: null,
          comentario: '',
        });
      });
  }

  private otorgarInsignias(estudiante: Estudiante, resultado: Resultado): Insignia[] {
    const total = this.bd.resultados.filter((r) => r.estudianteId === estudiante.id).length;
    const tieneCritica = resultado.desglose.some((d) => d.tipo === 'CRITICA');
    const candidatas: [string, boolean][] = [
      ['PRIMERA_LECTURA', total >= 1],
      ['NOTA_PERFECTA', resultado.nota === 20],
      ['LECTOR_CONSTANTE', total >= 5],
      ['PENSADOR_CRITICO', tieneCritica],
    ];
    const nuevas = candidatas
      .filter(([codigo, cumple]) => cumple && !estudiante.insignias.some((i) => i.codigo === codigo))
      .map(([codigo]) => INSIGNIAS[codigo]);
    estudiante.insignias.push(...nuevas);
    return structuredClone(nuevas);
  }

  private aplicarRevision(resultado: Resultado, revision: RevisionCritica): void {
    const critica = resultado.desglose.find((d) => d.tipo === 'CRITICA');
    if (!critica) {
      return;
    }
    critica.correctas += revision.puntaje;
    critica.pendientes = Math.max(0, critica.pendientes - 1);
    const notaAnterior = resultado.nota;
    resultado.nota = calcularNota(resultado.desglose);
    resultado.retroalimentacion = retroalimentar(resultado.desglose);
    if (revision.comentario.trim()) {
      resultado.retroalimentacion.push(`Comentario del docente: ${revision.comentario.trim()}`);
    }
    const estudiante = this.bd.estudiantes.find((e) => e.id === resultado.estudianteId);
    if (estudiante) {
      estudiante.puntos = Math.max(0, estudiante.puntos + (resultado.nota - notaAnterior) * PUNTOS_POR_NOTA);
    }
  }

  private acumularDesglose(resultados: readonly Resultado[]): DesgloseNivel[] {
    return TIPOS_PREGUNTA.map((tipo) =>
      resultados
        .flatMap((r) => r.desglose.filter((d) => d.tipo === tipo))
        .reduce<DesgloseNivel>(
          (acc, d) => ({
            tipo,
            correctas: acc.correctas + d.correctas,
            total: acc.total + d.total,
            pendientes: acc.pendientes + d.pendientes,
          }),
          { tipo, correctas: 0, total: 0, pendientes: 0 },
        ),
    );
  }

  private asignarIdsPreguntas(preguntas: Lectura['preguntas']): Lectura['preguntas'] {
    const maximo = this.bd.lecturas
      .flatMap((l) => l.preguntas)
      .reduce((max, p) => Math.max(max, p.id), 0);
    return preguntas.map((p, i) => ({ ...p, id: p.id > 0 ? p.id : maximo + i + 1 }));
  }

  private buscarLectura(id: number): Lectura {
    const lectura = this.bd.lecturas.find((l) => l.id === id);
    if (!lectura) {
      throw new Error('La lectura solicitada no existe.');
    }
    return lectura;
  }

  private buscarEstudiante(id: number): Estudiante {
    const estudiante = this.bd.estudiantes.find((e) => e.id === id);
    if (!estudiante) {
      throw new Error('El estudiante no está registrado.');
    }
    return estudiante;
  }

  private persistir(): void {
    this.almacenamiento.guardar(CLAVE_BD, this.bd);
  }
}
