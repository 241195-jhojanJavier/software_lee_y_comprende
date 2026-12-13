package pe.edu.unamba.leeycomprende.service.impl;

import pe.edu.unamba.leeycomprende.dto.request.CrearEvaluacionRequest;
import pe.edu.unamba.leeycomprende.dto.request.RespuestaRequest;
import pe.edu.unamba.leeycomprende.dto.request.RespuestaRevisionRequest;
import pe.edu.unamba.leeycomprende.dto.request.RevisarCriticaRequest;
import pe.edu.unamba.leeycomprende.dto.response.EvaluacionResponse;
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
import pe.edu.unamba.leeycomprende.exception.ReglaNegocioException;
import pe.edu.unamba.leeycomprende.mapper.EvaluacionMapper;
import pe.edu.unamba.leeycomprende.repository.EvaluacionRepository;
import pe.edu.unamba.leeycomprende.repository.LecturaRepository;
import pe.edu.unamba.leeycomprende.repository.PreguntaRepository;
import pe.edu.unamba.leeycomprende.repository.RespuestaDetalleRepository;
import pe.edu.unamba.leeycomprende.repository.UsuarioRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.lenient;

@ExtendWith(MockitoExtension.class)
class EvaluacionServiceImplTest {
    @Mock
    private EvaluacionRepository evaluacionRepository;
    @Mock
    private LecturaRepository lecturaRepository;
    @Mock
    private PreguntaRepository preguntaRepository;
    @Mock
    private RespuestaDetalleRepository respuestaRepository;
    @Mock
    private UsuarioRepository usuarioRepository;
    @Mock
    private EvaluacionMapper evaluacionMapper;
    @InjectMocks
    private EvaluacionServiceImpl service;

    private Usuario estudiante;
    private Lectura lectura;
    private Pregunta objetiva;
    private Pregunta abierta;

    @BeforeEach
    void setUp() {
        estudiante = new Usuario();
        estudiante.setId(5L);
        estudiante.setUsername("estudiante");
        estudiante.setRol(Rol.ESTUDIANTE);
        estudiante.setGrado((byte) 3);

        lectura = new Lectura();
        lectura.setId(12L);
        lectura.setGrado((byte) 3);
        lectura.setActivo(true);
        lectura.setDificultad(Dificultad.MEDIA);

        objetiva = pregunta(21L, TipoPregunta.OBJETIVA, NivelComprension.LITERAL, "2.50");
        objetiva.setRespuestaCorrecta("B");
        abierta = pregunta(22L, TipoPregunta.ABIERTA, NivelComprension.CRITICA, "7.50");

        lenient().when(usuarioRepository.findByUsername("estudiante")).thenReturn(Optional.of(estudiante));
        lenient().when(lecturaRepository.findById(12L)).thenReturn(Optional.of(lectura));
        lenient().when(preguntaRepository.findByLecturaIdOrderById(12L)).thenReturn(List.of(objetiva, abierta));
        lenient().when(evaluacionRepository.save(any(Evaluacion.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
    }

    @Test
    void calificaObjetivaYDejaAbiertaPendiente() {
        when(evaluacionMapper.toResponse(any(Evaluacion.class))).thenReturn(null);

        service.crear(new CrearEvaluacionRequest(12L, List.of(
                new RespuestaRequest(21L, "b"),
                new RespuestaRequest(22L, "El cóndor limpia su hábitat"))), "estudiante");

        ArgumentCaptor<Evaluacion> captor = ArgumentCaptor.forClass(Evaluacion.class);
        verify(evaluacionRepository).save(captor.capture());
        Evaluacion guardada = captor.getValue();
        assertEquals(EstadoEvaluacion.PENDIENTE_REVISION, guardada.getEstado());
        assertEquals(new BigDecimal("2.50"), guardada.getPuntajeLiteral());
        assertEquals(new BigDecimal("5.00"), guardada.getNotaVigesimal());
        assertEquals(Boolean.TRUE, guardada.getRespuestas().get(0).getEsCorrecta());
        assertEquals(null, guardada.getRespuestas().get(1).getEsCorrecta());
    }

    @Test
    void revisaRespuestaAbiertaYActualizaNota() {
        Evaluacion evaluacion = new Evaluacion();
        evaluacion.setId(30L);
        evaluacion.setEstudiante(estudiante);
        evaluacion.setLectura(lectura);
        evaluacion.setEstado(EstadoEvaluacion.PENDIENTE_REVISION);
        RespuestaDetalle detalle = new RespuestaDetalle();
        detalle.setId(45L);
        detalle.setEvaluacion(evaluacion);
        detalle.setPregunta(abierta);
        detalle.setPuntajeObtenido(BigDecimal.ZERO);
        evaluacion.setRespuestas(List.of(detalle));
        when(evaluacionRepository.findById(30L)).thenReturn(Optional.of(evaluacion));
        when(evaluacionMapper.toResponse(evaluacion)).thenReturn(null);

        service.revisarCritica(30L, new RevisarCriticaRequest(
                List.of(new RespuestaRevisionRequest(45L, new BigDecimal("5.00"), "Buena justificación")),
                "Buen trabajo"));

        assertEquals(EstadoEvaluacion.COMPLETA, evaluacion.getEstado());
        assertEquals(new BigDecimal("13.33"), evaluacion.getNotaVigesimal());
        assertEquals(new BigDecimal("5.00"), evaluacion.getPuntajeCritica());
        assertEquals(Boolean.FALSE, detalle.getEsCorrecta());
        assertEquals("Buen trabajo", evaluacion.getRetroalimentacion());
        verify(respuestaRepository).save(detalle);
    }

    @Test
    void rechazaPuntajeAbiertoSuperiorAlMaximo() {
        Evaluacion evaluacion = new Evaluacion();
        evaluacion.setId(30L);
        evaluacion.setEstado(EstadoEvaluacion.PENDIENTE_REVISION);
        RespuestaDetalle detalle = new RespuestaDetalle();
        detalle.setId(45L);
        detalle.setEvaluacion(evaluacion);
        detalle.setPregunta(abierta);
        detalle.setPuntajeObtenido(BigDecimal.ZERO);
        evaluacion.setRespuestas(List.of(detalle));
        when(evaluacionRepository.findById(30L)).thenReturn(Optional.of(evaluacion));

        assertThrows(ReglaNegocioException.class, () -> service.revisarCritica(30L,
                new RevisarCriticaRequest(
                        List.of(new RespuestaRevisionRequest(45L, new BigDecimal("8.00"), null)), null)));
    }

    @Test
    void rechazaRespuestasDuplicadas() {
        assertThrows(ReglaNegocioException.class, () -> service.crear(
                new CrearEvaluacionRequest(12L, List.of(
                        new RespuestaRequest(21L, "B"),
                        new RespuestaRequest(21L, "A"))), "estudiante"));
    }

    private Pregunta pregunta(Long id, TipoPregunta tipo, NivelComprension nivel, String puntaje) {
        Pregunta pregunta = new Pregunta();
        pregunta.setId(id);
        pregunta.setTipoPregunta(tipo);
        pregunta.setNivelComprension(nivel);
        pregunta.setPuntaje(new BigDecimal(puntaje));
        return pregunta;
    }
}
