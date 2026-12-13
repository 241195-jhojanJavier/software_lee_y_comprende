package pe.edu.unamba.leeycomprende.security;

import org.springframework.security.access.AccessDeniedException;
import pe.edu.unamba.leeycomprende.entity.Rol;
import pe.edu.unamba.leeycomprende.entity.Usuario;

/** Regla de alcance: un docente solo trabaja con el grado a su cargo; el superadministrador, con todos. */
public final class AlcanceDocente {
    private AlcanceDocente() {
    }

    /** Grado al que se limita el usuario, o null si no tiene restricción (administrador). */
    public static Integer gradoPermitido(Usuario usuario) {
        if (usuario.getRol() != Rol.DOCENTE) {
            return null;
        }
        if (usuario.getGrado() == null) {
            throw new AccessDeniedException("No tienes un grado a cargo asignado.");
        }
        return usuario.getGrado().intValue();
    }

    /** Lanza 403 si el docente intenta tocar un grado que no es el suyo. */
    public static void verificar(Usuario usuario, Integer gradoDelRecurso) {
        Integer permitido = gradoPermitido(usuario);
        if (permitido != null && !permitido.equals(gradoDelRecurso)) {
            throw new AccessDeniedException("Solo puedes trabajar con el " + permitido + ".º grado a tu cargo.");
        }
    }
}
