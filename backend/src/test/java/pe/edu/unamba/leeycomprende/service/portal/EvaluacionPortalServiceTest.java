package pe.edu.unamba.leeycomprende.service.portal;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.security.access.AccessDeniedException;
import pe.edu.unamba.leeycomprende.dto.portal.PortalDto;
import pe.edu.unamba.leeycomprende.entity.*;
import pe.edu.unamba.leeycomprende.exception.RecursoNoEncontradoException;
import pe.edu.unamba.leeycomprende.exception.ReglaNegocioException;
import pe.edu.unamba.leeycomprende.repository.*;
import pe.edu.unamba.leeycomprende.testsupport.Usuarios;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class EvaluacionPortalServiceTest {
    @Mock
    private EvaluacionRepository evaluacionRepository;
    @Mock
    private LecturaRepository lecturaRepository;
    @Mock
    private PreguntaRepository preguntaRepository;
    @Mock
    private RespuestaDetalleRepository respuestaDetalleRepository;
    @Mock
    private UsuarioRepository usuarioRepository;
    @Mock
    private InsigniaRepository insigniaRepository;
    @Mock
    private EstudianteInsigniaRepository estudianteInsigniaRepository;
    @Mock
    private LecturaOralPortalService lecturaOralPortalService;
    @InjectMocks
    private EvaluacionPortalService service;

    private Usuario estudiante;
    private Lectura lectura;
    private Pregunta literal;
    private Pregunta critica;

    @BeforeEach
    void preparar() {
        estudiante = Usuarios.con(Rol.ESTUDIANTE, 2);
        estudiante.setId(3L);
        estudiante.setNombres("Ana");
        lectura = new Lectura();
        lectura.setId(10L);
        lectura.setTitulo("El colibrí");
        lectura.setGrado((byte) 2);
        literal = pregunta(1L, NivelComprension.LITERAL, TipoPregunta.OBJETIVA, "A");
        critica = pregunta(2L, NivelComprension.CRITICA, TipoPregunta.ABIERTA, null);
        Usuario admin = Usuarios.con(Rol.ADMINISTRADOR, null);
        admin.setId(9L);
        when(usuarioRepository.findByUsername("est")).thenReturn(Optional.of(estudiante));
        when(usuarioRepository.findByUsername("admin")).thenReturn(Optional.of(admin));
        when(lecturaRepository.findById(10L)).thenReturn(Optional.of(lectura));
        when(preguntaRepository.findByLecturaIdOrderById(10L)).thenReturn(List.of(literal));
        when(evaluacionRepository.save(any())).thenAnswer(inv -> {
            Evaluacion e = inv.getArgument(0);
            e.setId(100L);
            return e;
        });
    }

    private Pregunta pregunta(Long id, NivelComprension nivel, TipoPregunta tipo, String correcta) {
        Pregunta p = new Pregunta();
        p.setId(id);
        p.setEnunciado("Pregunta " + id);
        p.setNivelComprension(nivel);
        p.setTipoPregunta(tipo);
        p.setRespuestaCorrecta(correcta);
        p.setPuntaje(BigDecimal.ONE);
        return p;
    }

    private Evaluacion evaluacion(Long id, int nota) {
        Evaluacion e = new Evaluacion();
        e.setId(id);
        e.setEstudiante(estudiante);
        e.setLectura(lectura);
        e.setNotaVigesimal(BigDecimal.valueOf(nota));
        return e;
    }

    private PortalDto.EnvioRespuestas envio(Long estudianteId) {
        return new PortalDto.EnvioRespuestas(10L, estudianteId,
                List.of(new PortalDto.RespuestaPregunta(1L, 0, null)));
    }

    private RespuestaDetalle conCriticaPendiente(Evaluacion e) {
        RespuestaDetalle objetiva = new RespuestaDetalle();
        objetiva.setEvaluacion(e);
        objetiva.setPregunta(literal);
        objetiva.setEsCorrecta(true);
        objetiva.setPuntajeObtenido(BigDecimal.ONE);
        RespuestaDetalle abierta = new RespuestaDetalle();
        abierta.setId(50L);
        abierta.setEvaluacion(e);
        abierta.setPregunta(critica);
        e.getRespuestas().add(objetiva);
        e.getRespuestas().add(abierta);
        return abierta;
    }

    @Test
    void primerIntentoSumaTodosLosPuntosYEntregaInsignia() {
        Insignia primera = new Insignia();
        primera.setId(1L);
        primera.setCodigo("PRIMERA_LECTURA");
        primera.setNombre("Primera lectura");
        when(insigniaRepository.findByCodigoAndActivaTrue("PRIMERA_LECTURA")).thenReturn(Optional.of(primera));
        when(evaluacionRepository.countByEstudianteId(3L)).thenReturn(1L);

        PortalDto.Resultado r = service.evaluar(envio(3L), "est");

        assertEquals(20, r.nota());
        assertEquals(120, r.puntosGanados());
        assertEquals(120, estudiante.getPuntos());
        assertEquals(1, r.insigniasNuevas().size());
    }

    @Test
    void reintentoSinMejoraNoSumaPuntos() {
        estudiante.setPuntos(120);
        when(evaluacionRepository.findByEstudianteIdAndLecturaId(3L, 10L))
                .thenReturn(List.of(evaluacion(1L, 20)));

        assertEquals(0, service.evaluar(envio(3L), "est").puntosGanados());
        assertEquals(120, estudiante.getPuntos());
    }

    @Test
    void reintentoConMejoraSumaSoloLaDiferencia() {
        estudiante.setPuntos(50);
        when(evaluacionRepository.findByEstudianteIdAndLecturaId(3L, 10L))
                .thenReturn(List.of(evaluacion(1L, 10)));

        assertEquals(70, service.evaluar(envio(3L), "est").puntosGanados());
        assertEquals(120, estudiante.getPuntos());
    }

    @Test
    void rechazaEnviosAjenosDeOtroGradoOInexistentes() {
        assertThrows(AccessDeniedException.class, () -> service.evaluar(envio(4L), "est"));
        lectura.setGrado((byte) 5);
        assertThrows(AccessDeniedException.class, () -> service.evaluar(envio(3L), "est"));
        lectura.setActivo(false);
        assertThrows(RecursoNoEncontradoException.class, () -> service.evaluar(envio(3L), "est"));
    }

    @Test
    void historialYDetalleMuestranLosPuntosDeCadaIntento() {
        Evaluacion primero = evaluacion(1L, 10);
        Evaluacion segundo = evaluacion(2L, 20);
        when(evaluacionRepository.findById(2L)).thenReturn(Optional.of(segundo));
        when(evaluacionRepository.findByEstudianteIdAndLecturaId(3L, 10L))
                .thenReturn(List.of(primero, segundo));
        when(evaluacionRepository.findByEstudianteIdOrderByFechaEvaluacionDesc(3L))
                .thenReturn(List.of(segundo, primero));

        assertEquals(70, service.obtener(2L, "est").puntosGanados());
        List<PortalDto.Resultado> historial = service.historial(3L, "est");
        assertEquals(70, historial.get(0).puntosGanados());
        assertEquals(50, historial.get(1).puntosGanados());
        assertThrows(AccessDeniedException.class, () -> service.historial(4L, "est"));
        assertThrows(RecursoNoEncontradoException.class, () -> service.obtener(99L, "est"));
    }

    @Test
    void docenteSoloVeResultadosDeSuGrado() {
        Usuario docente = Usuarios.con(Rol.DOCENTE, 4);
        when(usuarioRepository.findByUsername("doc")).thenReturn(Optional.of(docente));
        when(usuarioRepository.findById(3L)).thenReturn(Optional.of(estudiante));

        assertThrows(AccessDeniedException.class, () -> service.historial(3L, "doc"));
        assertThrows(RecursoNoEncontradoException.class, () -> service.historial(8L, "doc"));
    }

    @Test
    void revisarCriticaAjustaLosPuntos() {
        Evaluacion actual = evaluacion(1L, 20);
        RespuestaDetalle abierta = conCriticaPendiente(actual);
        estudiante.setPuntos(120);
        when(respuestaDetalleRepository.findById(50L)).thenReturn(Optional.of(abierta));
        when(evaluacionRepository.findByEstudianteIdAndLecturaId(3L, 10L)).thenReturn(List.of(actual));

        service.revisarCritica(50L, new PortalDto.RevisionCritica(0.0, " Argumenta más "), "admin");

        assertEquals(50, estudiante.getPuntos());
        assertEquals("Argumenta más", abierta.getComentarioDocente());
        assertThrows(ReglaNegocioException.class,
                () -> service.revisarCritica(50L, new PortalDto.RevisionCritica(1.0, null), "admin"));
    }

    @Test
    void revisarCriticaNoQuitaPuntosGanadosEnOtroIntento() {
        Evaluacion actual = evaluacion(2L, 20);
        RespuestaDetalle abierta = conCriticaPendiente(actual);
        estudiante.setPuntos(120);
        when(respuestaDetalleRepository.findById(50L)).thenReturn(Optional.of(abierta));
        when(evaluacionRepository.findByEstudianteIdAndLecturaId(3L, 10L))
                .thenReturn(List.of(evaluacion(1L, 20), actual));

        service.revisarCritica(50L, new PortalDto.RevisionCritica(0.0, null), "admin");

        assertEquals(120, estudiante.getPuntos());
    }

    @Test
    void revisarCriticaValidaPuntajeYExistencia() {
        assertThrows(ReglaNegocioException.class,
                () -> service.revisarCritica(50L, new PortalDto.RevisionCritica(0.7, null), "admin"));
        assertThrows(RecursoNoEncontradoException.class,
                () -> service.revisarCritica(51L, new PortalDto.RevisionCritica(1.0, null), "admin"));
    }

    @Test
    void listaCriticasPendientesYSeguimiento() {
        Evaluacion actual = evaluacion(1L, 20);
        RespuestaDetalle abierta = conCriticaPendiente(actual);
        when(respuestaDetalleRepository
                .findByPreguntaNivelComprensionAndEsCorrectaIsNullOrderByIdAsc(NivelComprension.CRITICA))
                .thenReturn(List.of(abierta));
        when(evaluacionRepository.findAll()).thenReturn(List.of(actual));
        when(lecturaOralPortalService.resumenPorEstudiante()).thenReturn(Map.of());
        when(usuarioRepository.findByRolAndActivoTrueOrderByGradoAscNombresAscApellidosAsc(Rol.ESTUDIANTE))
                .thenReturn(List.of(estudiante));

        assertEquals("Ana", service.criticasPendientes("admin").get(0).estudianteNombre());
        assertEquals(1, service.seguimiento("admin").get(0).lecturasCompletadas());
        verify(lecturaOralPortalService).resumenPorEstudiante();
    }
}
