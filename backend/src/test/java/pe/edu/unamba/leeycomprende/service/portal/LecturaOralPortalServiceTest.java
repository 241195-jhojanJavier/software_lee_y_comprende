package pe.edu.unamba.leeycomprende.service.portal;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;
import pe.edu.unamba.leeycomprende.dto.portal.PortalDto;
import pe.edu.unamba.leeycomprende.entity.Lectura;
import pe.edu.unamba.leeycomprende.entity.LecturaOral;
import pe.edu.unamba.leeycomprende.entity.Rol;
import pe.edu.unamba.leeycomprende.entity.Usuario;
import pe.edu.unamba.leeycomprende.exception.RecursoNoEncontradoException;
import pe.edu.unamba.leeycomprende.exception.ReglaNegocioException;
import pe.edu.unamba.leeycomprende.repository.LecturaOralRepository;
import pe.edu.unamba.leeycomprende.repository.LecturaRepository;
import pe.edu.unamba.leeycomprende.repository.UsuarioRepository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class LecturaOralPortalServiceTest {
    @Mock
    private LecturaOralRepository lecturaOralRepository;
    @Mock
    private LecturaRepository lecturaRepository;
    @Mock
    private UsuarioRepository usuarioRepository;
    @InjectMocks
    private LecturaOralPortalService service;

    private Usuario usuario(Long id, Rol rol, Byte grado) {
        Usuario u = new Usuario();
        u.setId(id);
        u.setUsername("u" + id);
        u.setRol(rol);
        u.setGrado(grado);
        return u;
    }

    private Lectura lectura(byte grado) {
        Lectura l = new Lectura();
        l.setId(10L);
        l.setTitulo("El colibrí");
        l.setGrado(grado);
        l.setActivo(true);
        return l;
    }

    private PortalDto.EnvioLecturaOral envio(Long estudianteId, int correctas) {
        return new PortalDto.EnvioLecturaOral(10L, estudianteId, 40, correctas, 4, 40 - correctas - 4, 30);
    }

    @Test
    void registraCalculandoPorcentajeYVelocidadEnElServidor() {
        Usuario ana = usuario(3L, Rol.ESTUDIANTE, (byte) 2);
        when(usuarioRepository.findByUsername("u3")).thenReturn(Optional.of(ana));
        when(lecturaRepository.findById(10L)).thenReturn(Optional.of(lectura((byte) 2)));
        when(lecturaOralRepository.save(any())).thenAnswer(inv -> {
            LecturaOral o = inv.getArgument(0);
            o.setId(1L);
            o.setFechaLectura(LocalDateTime.now());
            return o;
        });

        PortalDto.ResultadoLecturaOral r = service.registrar(envio(3L, 30), "u3");

        assertEquals(80.0, r.precision());
        assertEquals(68, r.palabrasPorMinuto());
        assertEquals(6, r.omitidas());
        assertEquals("El colibrí", r.lecturaTitulo());
    }

    @Test
    void rechazaEnviosAjenosDeOtroGradoOInvalidos() {
        Usuario ana = usuario(3L, Rol.ESTUDIANTE, (byte) 2);
        when(usuarioRepository.findByUsername("u3")).thenReturn(Optional.of(ana));
        assertThrows(AccessDeniedException.class, () -> service.registrar(envio(4L, 30), "u3"));

        when(lecturaRepository.findById(10L)).thenReturn(Optional.of(lectura((byte) 5)));
        assertThrows(AccessDeniedException.class, () -> service.registrar(envio(3L, 30), "u3"));

        when(lecturaRepository.findById(10L)).thenReturn(Optional.of(lectura((byte) 2)));
        assertThrows(ReglaNegocioException.class, () -> service.registrar(envio(3L, 39), "u3"));

        Lectura inactiva = lectura((byte) 2);
        inactiva.setActivo(false);
        when(lecturaRepository.findById(10L)).thenReturn(Optional.of(inactiva));
        assertThrows(RecursoNoEncontradoException.class, () -> service.registrar(envio(3L, 30), "u3"));

        Usuario docente = usuario(1L, Rol.DOCENTE, null);
        when(usuarioRepository.findByUsername("u1")).thenReturn(Optional.of(docente));
        assertThrows(AccessDeniedException.class, () -> service.registrar(envio(1L, 30), "u1"));
        verify(lecturaOralRepository, never()).save(any());
    }

    @Test
    void historialSoloPropioParaEstudiantesYLibreParaDocentes() {
        LecturaOral oral = new LecturaOral();
        oral.setId(1L);
        oral.setEstudiante(usuario(3L, Rol.ESTUDIANTE, (byte) 2));
        oral.setLectura(lectura((byte) 2));
        oral.setPalabrasTotal(10);
        oral.setPalabrasCorrectas(8);
        oral.setPalabrasAproximadas(1);
        oral.setPalabrasOmitidas(1);
        oral.setPrecisionLectura(new BigDecimal("85.00"));
        oral.setPalabrasPorMinuto(60);
        oral.setDuracionSegundos(9);
        when(usuarioRepository.findByUsername("u1")).thenReturn(Optional.of(usuario(1L, Rol.DOCENTE, null)));
        when(usuarioRepository.findByUsername("u3")).thenReturn(Optional.of(usuario(3L, Rol.ESTUDIANTE, (byte) 2)));
        when(lecturaOralRepository.findByEstudianteIdOrderByFechaLecturaAsc(3L)).thenReturn(List.of(oral));

        assertEquals(85.0, service.historial(3L, "u1").get(0).precision());
        assertEquals(1, service.historial(3L, "u3").size());
        assertThrows(AccessDeniedException.class, () -> service.historial(5L, "u3"));
    }

    @Test
    void resumePorEstudiante() {
        when(lecturaOralRepository.resumenPorEstudiante()).thenReturn(List.of(
                new Object[]{3L, 2L, 72.94},
                new Object[]{4L, 1L, null}));
        Map<Long, LecturaOralPortalService.ResumenOral> resumen = service.resumenPorEstudiante();
        assertEquals(new LecturaOralPortalService.ResumenOral(2, 72.9), resumen.get(3L));
        assertNull(resumen.get(4L).precision());
    }
}
