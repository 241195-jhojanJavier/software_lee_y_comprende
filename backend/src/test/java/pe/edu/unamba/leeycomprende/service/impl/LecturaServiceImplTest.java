package pe.edu.unamba.leeycomprende.service.impl;

import pe.edu.unamba.leeycomprende.dto.request.LecturaRequest;
import pe.edu.unamba.leeycomprende.dto.request.PreguntaRequest;
import pe.edu.unamba.leeycomprende.dto.request.ActualizarLecturaRequest;
import pe.edu.unamba.leeycomprende.entity.Dificultad;
import pe.edu.unamba.leeycomprende.entity.Lectura;
import pe.edu.unamba.leeycomprende.entity.NivelComprension;
import pe.edu.unamba.leeycomprende.entity.Rol;
import pe.edu.unamba.leeycomprende.entity.TipoPregunta;
import pe.edu.unamba.leeycomprende.entity.Usuario;
import pe.edu.unamba.leeycomprende.exception.ReglaNegocioException;
import pe.edu.unamba.leeycomprende.mapper.LecturaMapper;
import pe.edu.unamba.leeycomprende.repository.LecturaRepository;
import pe.edu.unamba.leeycomprende.repository.PreguntaRepository;
import pe.edu.unamba.leeycomprende.repository.UsuarioRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class LecturaServiceImplTest {
    @Mock
    private LecturaRepository lecturaRepository;
    @Mock
    private PreguntaRepository preguntaRepository;
    @Mock
    private UsuarioRepository usuarioRepository;
    @Mock
    private LecturaMapper lecturaMapper;
    @InjectMocks
    private LecturaServiceImpl service;

    @Test
    void rechazaPreguntaObjetivaSinOpcionesCompletas() {
        Usuario docente = new Usuario();
        docente.setRol(Rol.DOCENTE);
        when(usuarioRepository.findByUsername("docente")).thenReturn(Optional.of(docente));
        when(lecturaRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));
        PreguntaRequest pregunta = new PreguntaRequest("¿Cuál?", NivelComprension.LITERAL, TipoPregunta.OBJETIVA,
                "Una", null, "Tres", "Cuatro", "A", new BigDecimal("1.00"));
        LecturaRequest request = new LecturaRequest("Prueba", 3, "Ciencia", Dificultad.BAJA,
                "Texto de lectura", List.of(pregunta));

        assertThrows(ReglaNegocioException.class, () -> service.crear(request, "docente"));
        verify(preguntaRepository, org.mockito.Mockito.never()).saveAll(any());
    }

    @Test
    void creaLecturaYGuardaPreguntasConRespuestaPrivada() {
        Usuario docente = new Usuario();
        docente.setId(7L);
        docente.setRol(Rol.DOCENTE);
        when(usuarioRepository.findByUsername("docente")).thenReturn(Optional.of(docente));
        when(lecturaRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));
        when(preguntaRepository.saveAll(any())).thenAnswer(invocation -> invocation.getArgument(0));

        service.crear(new LecturaRequest(" Lectura ", 3, " Ciencia ", Dificultad.MEDIA,
                " Texto ", List.of(new PreguntaRequest("¿Cuál?", NivelComprension.LITERAL,
                        TipoPregunta.OBJETIVA, "A", "B", "C", "D", "b", new BigDecimal("2.00")))),
                "docente");

        var captor = org.mockito.ArgumentCaptor.forClass(Iterable.class);
        verify(preguntaRepository).saveAll(captor.capture());
        Object preguntaGuardada = captor.getValue().iterator().next();
        org.junit.jupiter.api.Assertions.assertEquals("B",
                ((pe.edu.unamba.leeycomprende.entity.Pregunta) preguntaGuardada).getRespuestaCorrecta());
    }

    @Test
    void docenteNoPuedeEditarLecturaDeOtroDocente() {
        Usuario docente = new Usuario();
        docente.setId(2L);
        docente.setRol(Rol.DOCENTE);
        Lectura lectura = new Lectura();
        Usuario otroDocente = new Usuario();
        otroDocente.setId(9L);
        lectura.setDocente(otroDocente);
        when(lecturaRepository.findById(4L)).thenReturn(Optional.of(lectura));
        when(usuarioRepository.findByUsername("docente")).thenReturn(Optional.of(docente));

        assertThrows(ReglaNegocioException.class, () -> service.actualizar(4L,
                new ActualizarLecturaRequest("Titulo", 2, "Área", Dificultad.BAJA, "Contenido"),
                "docente"));
    }
}
