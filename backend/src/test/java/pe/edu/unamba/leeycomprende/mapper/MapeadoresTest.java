package pe.edu.unamba.leeycomprende.mapper;

import pe.edu.unamba.leeycomprende.entity.Dificultad;
import pe.edu.unamba.leeycomprende.entity.EstadoEvaluacion;
import pe.edu.unamba.leeycomprende.entity.Evaluacion;
import pe.edu.unamba.leeycomprende.entity.Lectura;
import pe.edu.unamba.leeycomprende.entity.NivelComprension;
import pe.edu.unamba.leeycomprende.entity.Pregunta;
import pe.edu.unamba.leeycomprende.entity.RespuestaDetalle;
import pe.edu.unamba.leeycomprende.entity.Rol;
import pe.edu.unamba.leeycomprende.entity.TipoPregunta;
import pe.edu.unamba.leeycomprende.entity.Usuario;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

class MapeadoresTest {
    private final UsuarioMapper usuarioMapper = new UsuarioMapperImpl();
    private final PreguntaMapper preguntaMapper = new PreguntaMapperImpl();
    private final RespuestaDetalleMapper respuestaMapper = new RespuestaDetalleMapperImpl();
    private final LecturaMapper lecturaMapper = new LecturaMapperImpl(preguntaMapper);
    private final EvaluacionMapper evaluacionMapper = new EvaluacionMapperImpl(respuestaMapper);

    @Test
    void usuarioResponseNoIncluyeHashDeContrasena() {
        Usuario usuario = new Usuario();
        usuario.setId(1L);
        usuario.setUsername("estudiante");
        usuario.setPasswordHash("hash-no-publicar");
        usuario.setNombres("Ana");
        usuario.setApellidos("Rojas");
        usuario.setRol(Rol.ESTUDIANTE);
        usuario.setGrado((byte) 3);

        var response = usuarioMapper.toResponse(usuario);

        assertEquals(3, response.grado());
        assertEquals("estudiante", response.username());
    }

    @Test
    void preguntaPublicaNoExponeRespuestaCorrecta() {
        Pregunta pregunta = pregunta();
        pregunta.setRespuestaCorrecta("B");

        var response = preguntaMapper.toResponse(pregunta);

        assertEquals(TipoPregunta.OBJETIVA, response.tipoPregunta());
        assertEquals("Opcion B", response.opcionB());
    }

    @Test
    void lecturaMapeaDocenteYPreguntasSinSoluciones() {
        Usuario docente = new Usuario();
        docente.setId(9L);
        Lectura lectura = new Lectura();
        lectura.setId(2L);
        lectura.setTitulo("Lectura");
        lectura.setGrado((byte) 3);
        lectura.setDificultad(Dificultad.MEDIA);
        lectura.setDocente(docente);
        Pregunta pregunta = pregunta();
        pregunta.setLectura(lectura);
        lectura.setPreguntas(java.util.List.of(pregunta));

        var response = lecturaMapper.toResponse(lectura);

        assertEquals(9L, response.docenteId());
        assertEquals(3, response.grado());
        assertEquals(1, response.preguntas().size());
    }

    @Test
    void evaluacionMapeaIdentificadoresYRespuestas() {
        Usuario estudiante = new Usuario();
        estudiante.setId(4L);
        Lectura lectura = new Lectura();
        lectura.setId(5L);
        Pregunta pregunta = pregunta();
        pregunta.setId(6L);
        RespuestaDetalle respuesta = new RespuestaDetalle();
        respuesta.setId(7L);
        respuesta.setPregunta(pregunta);
        respuesta.setRespuestaEstudiante("B");
        respuesta.setEsCorrecta(true);
        respuesta.setPuntajeObtenido(new BigDecimal("2.50"));
        Evaluacion evaluacion = new Evaluacion();
        evaluacion.setId(8L);
        evaluacion.setEstudiante(estudiante);
        evaluacion.setLectura(lectura);
        evaluacion.setEstado(EstadoEvaluacion.COMPLETA);
        evaluacion.setRespuestas(java.util.List.of(respuesta));

        var response = evaluacionMapper.toResponse(evaluacion);

        assertEquals(4L, response.estudianteId());
        assertEquals(5L, response.lecturaId());
        assertEquals(6L, response.respuestas().get(0).preguntaId());
        assertNull(response.retroalimentacion());
    }

    private Pregunta pregunta() {
        Pregunta pregunta = new Pregunta();
        pregunta.setEnunciado("Pregunta de prueba");
        pregunta.setNivelComprension(NivelComprension.LITERAL);
        pregunta.setTipoPregunta(TipoPregunta.OBJETIVA);
        pregunta.setOpcionA("Opcion A");
        pregunta.setOpcionB("Opcion B");
        pregunta.setOpcionC("Opcion C");
        pregunta.setOpcionD("Opcion D");
        pregunta.setPuntaje(new BigDecimal("2.50"));
        return pregunta;
    }
}
