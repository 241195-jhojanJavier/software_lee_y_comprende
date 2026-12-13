package pe.edu.unamba.leeycomprende.controller;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.access.AccessDeniedException;
import pe.edu.unamba.leeycomprende.dto.portal.PortalDto;
import pe.edu.unamba.leeycomprende.entity.Rol;
import pe.edu.unamba.leeycomprende.testsupport.Usuarios;
import pe.edu.unamba.leeycomprende.service.portal.LecturaPortalService;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class LecturaControllerTest {
    @Mock
    private LecturaPortalService lecturaPortalService;
    @InjectMocks
    private LecturaController controller;

    private final User docente = (User) User.withUsername("docente").password("hash")
            .authorities("ROLE_DOCENTE").build();
    private final User estudiante = (User) User.withUsername("est").password("hash")
            .authorities("ROLE_ESTUDIANTE").build();

    @Test
    void ocultaRespuestasAEstudiantesYLasMuestraADocentes() {
        when(lecturaPortalService.listar(false, 3, null, null)).thenReturn(List.of());
        when(lecturaPortalService.listar(true, null, "Cuentos", "BASICA")).thenReturn(List.of());

        assertEquals(0, controller.listar(3, null, null, estudiante).size());
        controller.listar(null, "Cuentos", "BASICA", docente);

        verify(lecturaPortalService).listar(false, 3, null, null);
        verify(lecturaPortalService).listar(true, null, "Cuentos", "BASICA");
    }

    @Test
    void propagaIdentidadEnOperacionesDeEscritura() {
        PortalDto.Lectura lectura = new PortalDto.Lectura(null, "Lectura", "Comunicación", "BASICA", 3, "Texto",
                List.of(new PortalDto.Pregunta(0L, "CRITICA", "¿Qué opinas?", List.of(), null)));

        controller.crear(lectura, docente);
        controller.actualizar(1L, lectura, docente);
        controller.eliminar(1L, docente);

        verify(lecturaPortalService).crear(lectura, "docente");
        verify(lecturaPortalService).actualizar(1L, lectura, "docente");
        verify(lecturaPortalService).eliminar(1L, "docente");
    }

    @Test
    void estudianteSoloAccedeALecturasDeSuGrado() {
        var alumno = Usuarios.con(Rol.ESTUDIANTE, 2);
        when(lecturaPortalService.obtener(5L, false)).thenReturn(
                new PortalDto.Lectura(5L, "Otra", "Cuentos", "BASICA", 3, "Texto", List.of()));

        controller.listar(4, null, null, alumno);

        verify(lecturaPortalService).listar(false, 2, null, null);
        assertThrows(AccessDeniedException.class, () -> controller.obtener(5L, alumno));
    }
}
