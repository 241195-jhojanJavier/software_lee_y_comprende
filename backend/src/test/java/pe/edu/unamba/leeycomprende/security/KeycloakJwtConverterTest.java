package pe.edu.unamba.leeycomprende.security;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.oauth2.jwt.Jwt;
import pe.edu.unamba.leeycomprende.entity.Rol;
import pe.edu.unamba.leeycomprende.entity.Usuario;
import pe.edu.unamba.leeycomprende.repository.UsuarioRepository;
import pe.edu.unamba.leeycomprende.testsupport.Usuarios;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class KeycloakJwtConverterTest {
    @Mock
    private UsuarioRepository usuarioRepository;
    @InjectMocks
    private KeycloakJwtConverter converter;

    private Jwt.Builder token() {
        return Jwt.withTokenValue("t").header("alg", "none").claim("preferred_username", "ana");
    }

    private Usuario convertir(Jwt jwt) {
        return (Usuario) converter.convert(jwt).getPrincipal();
    }

    private void usuarioNuevo() {
        when(usuarioRepository.findByUsername("ana")).thenReturn(Optional.empty());
        when(usuarioRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
    }

    @Test
    void usaLaCuentaExistente() {
        Usuario existente = Usuarios.con(Rol.DOCENTE, 2);
        when(usuarioRepository.findByUsername("ana")).thenReturn(Optional.of(existente));

        assertEquals(existente, convertir(token().build()));
    }

    @Test
    void creaElEstudianteConSuGrado() {
        usuarioNuevo();

        Usuario u = convertir(token().claim("realm_access", Map.of("roles", List.of("ESTUDIANTE")))
                .claim("given_name", "Ana").claim("grado", List.of("3")).build());

        assertEquals(Rol.ESTUDIANTE, u.getRol());
        assertEquals((byte) 3, u.getGrado().byteValue());
        assertEquals("Ana", u.getNombres());
        assertEquals("-", u.getApellidos());
    }

    @Test
    void dejaSinGradoSiElTokenNoLoTrae() {
        usuarioNuevo();

        Usuario u = convertir(token().claim("realm_access", Map.of("roles", List.of("ESTUDIANTE"))).build());

        assertNull(u.getGrado());
    }

    @Test
    void rechazaTokensSinUsuarioSinRolOCuentasInactivas() {
        Jwt sinUsuario = Jwt.withTokenValue("t").header("alg", "none").claim("sub", "1").build();
        assertThrows(AuthenticationException.class, () -> converter.convert(sinUsuario));

        when(usuarioRepository.findByUsername("ana")).thenReturn(Optional.empty());
        assertThrows(AuthenticationException.class, () -> converter.convert(token().build()));

        Usuario inactivo = Usuarios.con(Rol.DOCENTE, 2);
        inactivo.setActivo(false);
        when(usuarioRepository.findByUsername("ana")).thenReturn(Optional.of(inactivo));
        assertThrows(DisabledException.class, () -> converter.convert(token().build()));
    }
}
