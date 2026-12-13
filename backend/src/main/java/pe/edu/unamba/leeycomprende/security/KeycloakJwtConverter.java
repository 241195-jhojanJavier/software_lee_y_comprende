package pe.edu.unamba.leeycomprende.security;

import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;
import pe.edu.unamba.leeycomprende.entity.Rol;
import pe.edu.unamba.leeycomprende.entity.Usuario;
import pe.edu.unamba.leeycomprende.repository.UsuarioRepository;

import java.util.Collection;
import java.util.List;
import java.util.Map;

/**
 * Convierte un JWT de Keycloak en la autenticación de la aplicación: el principal sigue siendo la entidad
 * {@link Usuario}, enlazada por «preferred_username». Si la cuenta existe en Keycloak pero aún no en la base
 * de datos (p. ej. un docente creado desde la consola de Keycloak) se crea en el primer ingreso.
 */
@Component
public class KeycloakJwtConverter implements Converter<Jwt, UsernamePasswordAuthenticationToken> {
    static final String MARCA_EXTERNA = "KEYCLOAK";
    private final UsuarioRepository usuarioRepository;

    public KeycloakJwtConverter(UsuarioRepository usuarioRepository) {
        this.usuarioRepository = usuarioRepository;
    }

    @Override
    public UsernamePasswordAuthenticationToken convert(Jwt jwt) {
        String username = jwt.getClaimAsString("preferred_username");
        if (username == null) {
            throw rechazo("El token no identifica al usuario");
        }
        Usuario usuario = usuarioRepository.findByUsername(username).orElseGet(() -> aprovisionar(jwt, username));
        if (!usuario.isEnabled()) {
            throw new DisabledException("Cuenta desactivada");
        }
        return UsernamePasswordAuthenticationToken.authenticated(usuario, jwt, usuario.getAuthorities());
    }

    private Usuario aprovisionar(Jwt jwt, String username) {
        Rol rol = rolDe(jwt);
        Usuario u = new Usuario();
        u.setUsername(username);
        u.setPasswordHash(MARCA_EXTERNA);
        u.setNombres(valor(jwt.getClaimAsString("given_name"), username));
        u.setApellidos(valor(jwt.getClaimAsString("family_name"), "-"));
        u.setRol(rol);
        u.setActivo(true);
        if (rol == Rol.ESTUDIANTE) {
            u.setGrado(gradoDe(jwt));
        }
        return usuarioRepository.save(u);
    }

    static Rol rolDe(Jwt jwt) {
        Object acceso = jwt.getClaim("realm_access");
        Collection<?> roles = acceso instanceof Map<?, ?> m && m.get("roles") instanceof Collection<?> c ? c : List.of();
        for (Rol r : new Rol[]{Rol.ADMINISTRADOR, Rol.DOCENTE, Rol.ESTUDIANTE}) {
            if (roles.contains(r.name())) {
                return r;
            }
        }
        throw rechazo("El usuario no tiene un rol asignado en Keycloak");
    }

    private static Byte gradoDe(Jwt jwt) {
        Object g = jwt.getClaim("grado");
        String texto = g instanceof Collection<?> c && !c.isEmpty() ? String.valueOf(c.iterator().next()) : String.valueOf(g);
        try {
            return Byte.valueOf(texto);
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private static String valor(String v, String porDefecto) {
        return v == null || v.isBlank() ? porDefecto : v;
    }

    private static AuthenticationException rechazo(String mensaje) {
        return new OAuth2AuthenticationException(new org.springframework.security.oauth2.core.OAuth2Error("invalid_token", mensaje, null));
    }
}
