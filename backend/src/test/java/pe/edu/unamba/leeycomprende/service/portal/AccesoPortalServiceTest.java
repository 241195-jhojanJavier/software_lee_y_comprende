package pe.edu.unamba.leeycomprende.service.portal;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import pe.edu.unamba.leeycomprende.dto.portal.PortalDto;
import pe.edu.unamba.leeycomprende.entity.Rol;
import pe.edu.unamba.leeycomprende.entity.Usuario;
import pe.edu.unamba.leeycomprende.exception.ReglaNegocioException;
import pe.edu.unamba.leeycomprende.repository.EstudianteInsigniaRepository;
import pe.edu.unamba.leeycomprende.repository.UsuarioRepository;
import pe.edu.unamba.leeycomprende.security.KeycloakClient;
import pe.edu.unamba.leeycomprende.security.KeycloakJwtConverter;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AccesoPortalServiceTest {
    @Mock
    private UsuarioRepository usuarioRepository;
    @Mock
    private EstudianteInsigniaRepository estudianteInsigniaRepository;
    @Mock
    private KeycloakClient keycloak;
    @Mock
    private KeycloakJwtConverter jwtConverter;
    @Mock
    private JwtDecoder jwtDecoder;
    @InjectMocks
    private AccesoPortalService service;

    private Usuario usuario(Long id, Rol rol) {
        Usuario u = new Usuario();
        u.setId(id);
        u.setUsername("u" + id);
        u.setNombres("Ana");
        u.setApellidos("Rojas");
        u.setRol(rol);
        u.setGrado(rol == Rol.ESTUDIANTE ? (byte) 2 : null);
        u.setPasswordHash("KEYCLOAK");
        return u;
    }

    @Test
    void estudianteIngresaConElTokenDeKeycloak() {
        when(usuarioRepository.findById(3L)).thenReturn(Optional.of(usuario(3L, Rol.ESTUDIANTE)));
        when(keycloak.iniciarSesion("u3", "clave123", "Contraseña incorrecta.")).thenReturn("kc-token");

        var sesion = service.loginEstudiante(new PortalDto.LoginEstudiante(3L, "clave123"));

        assertEquals("ESTUDIANTE", sesion.rol());
        assertEquals("kc-token", sesion.token());
    }

    @Test
    void contrasenaIncorrectaPropagaElError() {
        when(usuarioRepository.findById(3L)).thenReturn(Optional.of(usuario(3L, Rol.ESTUDIANTE)));
        when(keycloak.iniciarSesion(any(), any(), any())).thenThrow(new ReglaNegocioException("Contraseña incorrecta."));

        var error = assertThrows(ReglaNegocioException.class,
                () -> service.loginEstudiante(new PortalDto.LoginEstudiante(3L, "mal")));
        assertEquals("Contraseña incorrecta.", error.getMessage());
    }

    @Test
    void registroCreaLaCuentaEnKeycloakSinGuardarLaContrasena() {
        when(usuarioRepository.save(any(Usuario.class))).thenAnswer(invocation -> invocation.getArgument(0));

        service.registrar(new PortalDto.EstudianteRegistro("María Quispe Huamán", 4, "secreta1"));

        ArgumentCaptor<Usuario> captor = ArgumentCaptor.forClass(Usuario.class);
        verify(usuarioRepository).save(captor.capture());
        assertNotEquals("secreta1", captor.getValue().getPasswordHash());
        verify(keycloak).crearUsuario(eq(captor.getValue().getUsername()), eq("María"), eq("Quispe Huamán"),
                eq("secreta1"), eq("ESTUDIANTE"), eq(4));
    }

    @Test
    void superadministradorRecibeSuPropioRol() {
        Usuario admin = usuario(1L, Rol.ADMINISTRADOR);
        when(keycloak.iniciarSesion(eq("admin"), eq("admin"), any())).thenReturn("kc-token");
        when(jwtDecoder.decode("kc-token")).thenReturn(mock(Jwt.class));
        when(jwtConverter.convert(any())).thenReturn(
                UsernamePasswordAuthenticationToken.authenticated(admin, null, admin.getAuthorities()));

        var sesion = service.loginDocente(new PortalDto.CredencialesDocente("admin", "admin", null));

        assertEquals("ADMINISTRADOR", sesion.rol());
        assertEquals("kc-token", sesion.token());
    }

    @Test
    void estudianteNoPuedeUsarElAccesoDocente() {
        Usuario ana = usuario(3L, Rol.ESTUDIANTE);
        when(keycloak.iniciarSesion(any(), any(), any())).thenReturn("kc-token");
        when(jwtDecoder.decode("kc-token")).thenReturn(mock(Jwt.class));
        when(jwtConverter.convert(any())).thenReturn(
                UsernamePasswordAuthenticationToken.authenticated(ana, null, ana.getAuthorities()));

        assertThrows(ReglaNegocioException.class,
                () -> service.loginDocente(new PortalDto.CredencialesDocente("u3", "x", null)));
    }

    private PortalDto.Sesion ingresarDocente(Usuario docente, Integer gradoElegido) {
        when(keycloak.iniciarSesion(any(), any(), any())).thenReturn("kc-token");
        when(jwtDecoder.decode("kc-token")).thenReturn(mock(Jwt.class));
        when(jwtConverter.convert(any())).thenReturn(
                UsernamePasswordAuthenticationToken.authenticated(docente, null, docente.getAuthorities()));
        return service.loginDocente(new PortalDto.CredencialesDocente("doc", "123456", gradoElegido));
    }

    @Test
    void docenteIngresaSoloAlGradoQueTieneACargo() {
        Usuario docente = usuario(7L, Rol.DOCENTE);
        docente.setGrado((byte) 3);

        assertEquals(3, ingresarDocente(docente, 3).grado());
        var error = assertThrows(ReglaNegocioException.class, () -> ingresarDocente(docente, 4));
        assertEquals("No estás a cargo del 4.º grado.", error.getMessage());
        assertThrows(ReglaNegocioException.class, () -> ingresarDocente(docente, null));
    }

    @Test
    void docenteSinGradoAsignadoNoIngresa() {
        assertThrows(ReglaNegocioException.class, () -> ingresarDocente(usuario(8L, Rol.DOCENTE), 1));
    }
}
