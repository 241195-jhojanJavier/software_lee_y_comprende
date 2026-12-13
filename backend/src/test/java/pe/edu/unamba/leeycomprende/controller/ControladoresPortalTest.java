package pe.edu.unamba.leeycomprende.controller;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import pe.edu.unamba.leeycomprende.dto.portal.PortalDto;
import pe.edu.unamba.leeycomprende.service.portal.AccesoPortalService;
import pe.edu.unamba.leeycomprende.service.portal.AdministracionPortalService;
import pe.edu.unamba.leeycomprende.service.portal.EvaluacionPortalService;
import pe.edu.unamba.leeycomprende.service.portal.LecturaOralPortalService;

import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class ControladoresPortalTest {
    @Mock
    private AccesoPortalService accesoService;
    @Mock
    private AdministracionPortalService administracionService;
    @Mock
    private EvaluacionPortalService evaluacionService;
    @Mock
    private LecturaOralPortalService lecturaOralService;

    private final UserDetails usuario = User.withUsername("ana").password("x").authorities("ROLE_DOCENTE").build();

    @Test
    void accesoDelegaEnElServicio() {
        AccesoPortalController controller = new AccesoPortalController(accesoService);
        PortalDto.CredencialesDocente docente = new PortalDto.CredencialesDocente("doc", "clave", 2);
        PortalDto.LoginEstudiante estudiante = new PortalDto.LoginEstudiante(3L, "clave");

        controller.loginDocente(docente);
        controller.loginEstudiante(estudiante);

        verify(accesoService).loginDocente(docente);
        verify(accesoService).loginEstudiante(estudiante);
    }

    @Test
    void estudiantesDelegaEnLosServicios() {
        EstudianteController controller = new EstudianteController(accesoService, evaluacionService);
        PortalDto.EstudianteRegistro registro = new PortalDto.EstudianteRegistro("Ana Paz", 2, "clave1");

        controller.listar(2);
        controller.registrar(registro);
        controller.obtener(3L);
        controller.resultados(3L, usuario);

        verify(accesoService).listarPorGrado(2);
        verify(accesoService).registrar(registro);
        verify(accesoService).obtener(3L);
        verify(evaluacionService).historial(3L, "ana");
    }

    @Test
    void administracionDelegaEnElServicio() {
        AdministracionController controller = new AdministracionController(administracionService);
        PortalDto.NuevoDocente nuevo = new PortalDto.NuevoDocente("doc.6", "Ana", "Paz", "clave1", 2);
        PortalDto.CambioContrasena contrasena = new PortalDto.CambioContrasena("clave2");
        PortalDto.CambioEstado estado = new PortalDto.CambioEstado(false);

        controller.resumen();
        controller.usuarios();
        controller.crearDocente(nuevo);
        controller.cambiarContrasena(4L, contrasena);
        controller.cambiarEstado(4L, estado, usuario);

        verify(administracionService).resumen();
        verify(administracionService).usuarios();
        verify(administracionService).crearDocente(nuevo);
        verify(administracionService).cambiarContrasena(4L, contrasena);
        verify(administracionService).cambiarEstado(4L, estado, "ana");
    }

    @Test
    void lecturaOralYSeguimientoDeleganEnLosServicios() {
        LecturaOralController oral = new LecturaOralController(lecturaOralService);
        PortalDto.EnvioLecturaOral envio = new PortalDto.EnvioLecturaOral(1L, 3L, 10, 8, 1, 1, 9);

        oral.registrar(envio, usuario);
        oral.historial(3L, usuario);
        new SeguimientoController(evaluacionService).seguimiento(usuario);

        verify(lecturaOralService).registrar(envio, "ana");
        verify(lecturaOralService).historial(3L, "ana");
        verify(evaluacionService).seguimiento("ana");
    }
}
