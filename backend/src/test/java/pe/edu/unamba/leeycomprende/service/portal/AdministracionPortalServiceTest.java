package pe.edu.unamba.leeycomprende.service.portal;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Sort;
import pe.edu.unamba.leeycomprende.security.KeycloakClient;
import pe.edu.unamba.leeycomprende.dto.portal.PortalDto;
import pe.edu.unamba.leeycomprende.entity.EstadoEvaluacion;
import pe.edu.unamba.leeycomprende.entity.Rol;
import pe.edu.unamba.leeycomprende.entity.Usuario;
import pe.edu.unamba.leeycomprende.exception.ReglaNegocioException;
import pe.edu.unamba.leeycomprende.repository.EvaluacionRepository;
import pe.edu.unamba.leeycomprende.repository.LecturaRepository;
import pe.edu.unamba.leeycomprende.repository.UsuarioRepository;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyByte;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdministracionPortalServiceTest {
    @Mock
    private UsuarioRepository usuarioRepository;
    @Mock
    private LecturaRepository lecturaRepository;
    @Mock
    private EvaluacionRepository evaluacionRepository;
    @Mock
    private KeycloakClient keycloak;
    @InjectMocks
    private AdministracionPortalService service;

    private Usuario usuario(Long id, String username, Rol rol) {
        Usuario u = new Usuario();
        u.setId(id);
        u.setUsername(username);
        u.setNombres("Nombre");
        u.setApellidos("Apellido");
        u.setRol(rol);
        u.setActivo(true);
        u.setPasswordHash("x");
        return u;
    }

    @Test
    void resumenReuneTotalesDelSistema() {
        when(usuarioRepository.countByRolAndGradoAndActivoTrue(eq(Rol.ESTUDIANTE), anyByte())).thenReturn(2L);
        when(usuarioRepository.countByRolAndActivoTrue(Rol.ESTUDIANTE)).thenReturn(10L);
        when(usuarioRepository.countByRolAndActivoTrue(Rol.DOCENTE)).thenReturn(3L);
        when(lecturaRepository.countByActivoTrue()).thenReturn(7L);
        when(evaluacionRepository.count()).thenReturn(20L);
        when(evaluacionRepository.countByEstado(EstadoEvaluacion.PENDIENTE_REVISION)).thenReturn(4L);
        when(evaluacionRepository.promedioNotas()).thenReturn(14.456);

        var resumen = service.resumen();
        assertEquals(10, resumen.estudiantes());
        assertEquals(3, resumen.docentes());
        assertEquals(7, resumen.lecturas());
        assertEquals(20, resumen.evaluaciones());
        assertEquals(4, resumen.evaluacionesPendientes());
        assertEquals(14.5, resumen.promedioGeneral());
        assertEquals(5, resumen.estudiantesPorGrado().size());
    }

    @Test
    void listaUsuariosConSusEvaluaciones() {
        when(evaluacionRepository.contarPorEstudiante()).thenReturn(List.<Object[]>of(new Object[]{5L, 3L}));
        when(usuarioRepository.findAll(any(Sort.class)))
                .thenReturn(List.of(usuario(1L, "admin", Rol.ADMINISTRADOR), usuario(5L, "ana", Rol.ESTUDIANTE)));

        var usuarios = service.usuarios();
        assertEquals("ADMINISTRADOR", usuarios.get(0).rol());
        assertEquals(0, usuarios.get(0).evaluaciones());
        assertEquals(3, usuarios.get(1).evaluaciones());
    }

    @Test
    void creaDocenteYLoRegistraEnKeycloak() {
        when(usuarioRepository.existsByUsername("rosa")).thenReturn(false);
        when(usuarioRepository.save(any(Usuario.class))).thenAnswer(invocation -> invocation.getArgument(0));

        var creado = service.crearDocente(new PortalDto.NuevoDocente(" rosa ", "Rosa", "Quispe", "docente1", 2));

        ArgumentCaptor<Usuario> captor = ArgumentCaptor.forClass(Usuario.class);
        verify(usuarioRepository).save(captor.capture());
        assertEquals(Rol.DOCENTE, captor.getValue().getRol());
        verify(keycloak).crearUsuario("rosa", "Rosa", "Quispe", "docente1", "DOCENTE", 2);
        assertEquals("rosa", creado.usuario());
    }

    @Test
    void rechazaUsuarioDuplicado() {
        when(usuarioRepository.existsByUsername("rosa")).thenReturn(true);
        assertThrows(ReglaNegocioException.class,
                () -> service.crearDocente(new PortalDto.NuevoDocente("rosa", "Rosa", "Quispe", "docente1", 2)));
    }

    @Test
    void restableceContrasenaEnKeycloak() {
        Usuario ana = usuario(5L, "ana", Rol.ESTUDIANTE);
        when(usuarioRepository.findById(5L)).thenReturn(Optional.of(ana));

        service.cambiarContrasena(5L, new PortalDto.CambioContrasena("nueva123"));

        verify(keycloak).cambiarContrasena("ana", "nueva123");
    }

    @Test
    void desactivaCuentasPeroNoLaPropia() {
        Usuario ana = usuario(5L, "ana", Rol.ESTUDIANTE);
        Usuario admin = usuario(1L, "admin", Rol.ADMINISTRADOR);
        when(usuarioRepository.findById(5L)).thenReturn(Optional.of(ana));
        when(usuarioRepository.findById(1L)).thenReturn(Optional.of(admin));

        assertFalse(service.cambiarEstado(5L, new PortalDto.CambioEstado(false), "admin").activo());
        assertThrows(ReglaNegocioException.class,
                () -> service.cambiarEstado(1L, new PortalDto.CambioEstado(false), "admin"));
    }
}
