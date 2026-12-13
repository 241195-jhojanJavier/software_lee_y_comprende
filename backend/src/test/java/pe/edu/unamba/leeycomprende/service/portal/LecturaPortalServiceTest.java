package pe.edu.unamba.leeycomprende.service.portal;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentMatchers;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import pe.edu.unamba.leeycomprende.dto.portal.PortalDto;
import pe.edu.unamba.leeycomprende.entity.*;
import pe.edu.unamba.leeycomprende.exception.RecursoNoEncontradoException;
import pe.edu.unamba.leeycomprende.exception.ReglaNegocioException;
import pe.edu.unamba.leeycomprende.repository.*;
import pe.edu.unamba.leeycomprende.testsupport.Usuarios;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class LecturaPortalServiceTest {
    @Mock
    private LecturaRepository lecturaRepository;
    @Mock
    private PreguntaRepository preguntaRepository;
    @Mock
    private RespuestaDetalleRepository respuestaDetalleRepository;
    @Mock
    private UsuarioRepository usuarioRepository;
    @InjectMocks
    private LecturaPortalService service;

    private Lectura lectura;
    private Pregunta existente;

    @BeforeEach
    void preparar() {
        lectura = new Lectura();
        lectura.setId(10L);
        lectura.setTitulo("El colibrí");
        lectura.setAreaTematica("Cuentos");
        lectura.setDificultad(Dificultad.BAJA);
        lectura.setContenido("Texto");
        lectura.setGrado((byte) 2);
        existente = new Pregunta();
        existente.setId(1L);
        existente.setEnunciado("¿Quién?");
        existente.setNivelComprension(NivelComprension.LITERAL);
        existente.setTipoPregunta(TipoPregunta.OBJETIVA);
        existente.setOpcionA("Ana");
        existente.setOpcionB("Luis");
        existente.setRespuestaCorrecta("B");
        existente.setPuntaje(BigDecimal.ONE);
        lectura.setPreguntas(new ArrayList<>(List.of(existente)));
        Usuario admin = Usuarios.con(Rol.ADMINISTRADOR, null);
        when(usuarioRepository.findByUsername("admin")).thenReturn(Optional.of(admin));
        when(lecturaRepository.findById(10L)).thenReturn(Optional.of(lectura));
        when(lecturaRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(preguntaRepository.findByLecturaIdOrderById(10L)).thenReturn(List.of(existente));
    }

    private PortalDto.Lectura dto(List<PortalDto.Pregunta> preguntas) {
        return new PortalDto.Lectura(null, " Nueva ", "Cuentos", "INTERMEDIA", 2, "Texto", preguntas);
    }

    private PortalDto.Pregunta objetiva(Long id, List<String> opciones) {
        return new PortalDto.Pregunta(id, "LITERAL", "¿Cuál?", opciones, 0);
    }

    @Test
    void listaYOcultaLaRespuestaCorrecta() {
        when(lecturaRepository.findAll(ArgumentMatchers.<Specification<Lectura>>any(), any(Sort.class)))
                .thenReturn(List.of(lectura));

        assertNull(service.listar(false).get(0).preguntas().get(0).respuestaCorrecta());
        assertEquals(1, service.listar(true, 2, "Cuentos", "basica").get(0).preguntas().get(0).respuestaCorrecta());
        assertEquals("El colibrí", service.obtener(10L, true).titulo());
    }

    @Test
    void creaLecturaRecortandoEspacios() {
        PortalDto.Lectura creada = service.crear(dto(List.of(objetiva(null, List.of("Sí", "No")))), "admin");

        assertEquals("Nueva", creada.titulo());
        verify(preguntaRepository).save(any(Pregunta.class));
    }

    @Test
    void rechazaPreguntaConUnaSolaOpcionYLecturaSinPreguntas() {
        assertThrows(ReglaNegocioException.class,
                () -> service.crear(dto(List.of(objetiva(null, List.of("Sola")))), "admin"));
        assertThrows(ReglaNegocioException.class, () -> service.crear(dto(List.of()), "admin"));
    }

    @Test
    void actualizaConservandoYReemplazandoPreguntas() {
        service.actualizar(10L, dto(List.of(objetiva(1L, List.of("Sí", "No")))), "admin");
        assertEquals("Sí", existente.getOpcionA());

        service.actualizar(10L, dto(List.of(objetiva(null, List.of("Sí", "No")))), "admin");
        verify(preguntaRepository).delete(existente);
    }

    @Test
    void noPermiteQuitarPreguntasRespondidas() {
        when(respuestaDetalleRepository.existsByPreguntaId(1L)).thenReturn(true);

        assertThrows(ReglaNegocioException.class,
                () -> service.actualizar(10L, dto(List.of(objetiva(null, List.of("Sí", "No")))), "admin"));
    }

    @Test
    void eliminaDeFormaLogica() {
        service.eliminar(10L, "admin");

        assertFalse(lectura.getActivo());
        assertThrows(RecursoNoEncontradoException.class, () -> service.obtener(10L, true));
    }
}
