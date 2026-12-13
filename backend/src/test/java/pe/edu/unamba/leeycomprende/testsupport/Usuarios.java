package pe.edu.unamba.leeycomprende.testsupport;

import pe.edu.unamba.leeycomprende.entity.Rol;
import pe.edu.unamba.leeycomprende.entity.Usuario;

/** Fábrica de usuarios para las pruebas. */
public final class Usuarios {
    private Usuarios() {
    }

    public static Usuario con(Rol rol, Integer grado) {
        Usuario u = new Usuario();
        u.setUsername(rol.name().toLowerCase());
        u.setRol(rol);
        u.setGrado(grado == null ? null : grado.byteValue());
        u.setPasswordHash("KEYCLOAK");
        return u;
    }
}
