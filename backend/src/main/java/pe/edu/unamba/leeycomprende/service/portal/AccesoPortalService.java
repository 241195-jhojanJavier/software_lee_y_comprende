package pe.edu.unamba.leeycomprende.service.portal;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pe.edu.unamba.leeycomprende.dto.portal.PortalDto;
import pe.edu.unamba.leeycomprende.entity.Rol;
import pe.edu.unamba.leeycomprende.entity.Usuario;
import pe.edu.unamba.leeycomprende.exception.RecursoNoEncontradoException;
import pe.edu.unamba.leeycomprende.exception.ReglaNegocioException;
import pe.edu.unamba.leeycomprende.repository.EstudianteInsigniaRepository;
import pe.edu.unamba.leeycomprende.repository.UsuarioRepository;
import pe.edu.unamba.leeycomprende.security.KeycloakClient;
import pe.edu.unamba.leeycomprende.security.KeycloakJwtConverter;

import java.util.Arrays;
import java.util.List;
import java.util.UUID;

/**
 * Acceso al portal tal como lo diseña el frontend: el docente (o el superadministrador) ingresa con
 * usuario y contraseña; el estudiante elige su grado, toca su nombre y escribe su contraseña.
 * Las credenciales viven en Keycloak; la base solo guarda el perfil.
 */
@Service
public class AccesoPortalService {

    private final UsuarioRepository usuarioRepository;
    private final EstudianteInsigniaRepository estudianteInsigniaRepository;
    private final KeycloakClient keycloak;
    private final KeycloakJwtConverter jwtConverter;
    private final org.springframework.security.oauth2.jwt.JwtDecoder jwtDecoder;

    public AccesoPortalService(UsuarioRepository usuarioRepository,
                               EstudianteInsigniaRepository estudianteInsigniaRepository, KeycloakClient keycloak,
                               KeycloakJwtConverter jwtConverter,
                               org.springframework.security.oauth2.jwt.JwtDecoder jwtDecoder) {
        this.jwtConverter = jwtConverter;
        this.jwtDecoder = jwtDecoder;
        this.usuarioRepository = usuarioRepository;
        this.estudianteInsigniaRepository = estudianteInsigniaRepository;
        this.keycloak = keycloak;
    }

    /** El docente (o superadmin) se autentica contra Keycloak; el token devuelto es el de Keycloak. */
    @Transactional
    public PortalDto.Sesion loginDocente(PortalDto.CredencialesDocente credenciales) {
        final String invalido = "Usuario o contraseña incorrectos.";
        String token = keycloak.iniciarSesion(credenciales.usuario(), credenciales.contrasena(), invalido);
        Usuario usuario;
        try {
            // El conversor enlaza con la tabla usuarios y crea la cuenta si es el primer ingreso.
            usuario = (Usuario) jwtConverter.convert(jwtDecoder.decode(token)).getPrincipal();
        } catch (org.springframework.security.core.AuthenticationException | org.springframework.security.oauth2.jwt.JwtException e) {
            throw new ReglaNegocioException(invalido);
        }
        if (usuario.getRol() == Rol.ESTUDIANTE) {
            throw new ReglaNegocioException("Este acceso es exclusivo para docentes.");
        }
        Integer grado = null;
        if (usuario.getRol() == Rol.DOCENTE) {
            if (usuario.getGrado() == null) {
                throw new ReglaNegocioException("Tu cuenta aún no tiene un grado a cargo. Avisa al administrador.");
            }
            if (credenciales.grado() == null) {
                throw new ReglaNegocioException("Elige el grado a tu cargo.");
            }
            if (!credenciales.grado().equals(usuario.getGrado().intValue())) {
                throw new ReglaNegocioException("No estás a cargo del " + credenciales.grado() + ".º grado.");
            }
            grado = credenciales.grado();
        }
        return new PortalDto.Sesion(token, usuario.getRol().name(), PortalMapper.nombreCompleto(usuario), usuario.getId(), grado);
    }

    @Transactional(readOnly = true)
    public PortalDto.Sesion loginEstudiante(PortalDto.LoginEstudiante login) {
        Usuario estudiante = buscarEstudiante(login.estudianteId());
        String token = keycloak.iniciarSesion(estudiante.getUsername(), login.contrasena(), "Contraseña incorrecta.");
        return new PortalDto.Sesion(token, "ESTUDIANTE", PortalMapper.nombreCompleto(estudiante), estudiante.getId(),
                estudiante.getGrado() == null ? null : estudiante.getGrado().intValue());
    }

    @Transactional(readOnly = true)
    public List<PortalDto.Estudiante> listarPorGrado(int grado) {
        if (grado < 1 || grado > 5) {
            throw new ReglaNegocioException("El grado debe estar entre 1 y 5.");
        }
        return usuarioRepository.findByRolAndGradoAndActivoTrueOrderByNombresAscApellidosAsc(
                Rol.ESTUDIANTE, (byte) grado).stream().map(this::estudiante).toList();
    }

    @Transactional(readOnly = true)
    public PortalDto.Estudiante obtener(Long id) {
        return estudiante(buscarEstudiante(id));
    }

    @Transactional
    public PortalDto.Estudiante registrar(PortalDto.EstudianteRegistro registro) {
        String[] palabras = registro.nombres().trim().split("\\s+");
        // Convención: con 3 o más palabras, las dos últimas son los apellidos.
        int corte = palabras.length >= 3 ? palabras.length - 2 : 1;
        Usuario usuario = new Usuario();
        usuario.setUsername("est-" + UUID.randomUUID().toString().replace("-", "").substring(0, 16));
        usuario.setPasswordHash("KEYCLOAK");
        usuario.setNombres(recortar(String.join(" ", Arrays.copyOfRange(palabras, 0, corte))));
        usuario.setApellidos(recortar(String.join(" ", Arrays.copyOfRange(palabras, corte, palabras.length))));
        usuario.setRol(Rol.ESTUDIANTE);
        usuario.setGrado(registro.grado().byteValue());
        usuario.setActivo(true);
        Usuario guardado = usuarioRepository.save(usuario);
        // Si Keycloak falla se lanza la excepción y la transacción deshace el registro en la base.
        keycloak.crearUsuario(guardado.getUsername(), guardado.getNombres(), guardado.getApellidos(),
                registro.contrasena(), Rol.ESTUDIANTE.name(), registro.grado());
        return estudiante(guardado);
    }

    private Usuario buscarEstudiante(Long id) {
        return usuarioRepository.findById(id)
                .filter(u -> u.getRol() == Rol.ESTUDIANTE && Boolean.TRUE.equals(u.getActivo()))
                .orElseThrow(() -> new RecursoNoEncontradoException("El estudiante no está registrado."));
    }

    private PortalDto.Estudiante estudiante(Usuario usuario) {
        List<PortalDto.Insignia> insignias = usuario.getId() == null ? List.of()
                : estudianteInsigniaRepository.findByEstudianteIdOrderByFechaObtencionAsc(usuario.getId()).stream()
                .map(ei -> PortalMapper.insignia(ei.getInsignia())).toList();
        return new PortalDto.Estudiante(usuario.getId(), PortalMapper.nombreCompleto(usuario),
                PortalMapper.grado(usuario.getGrado()), usuario.getPuntos(), insignias);
    }

    private static String recortar(String texto) {
        return texto.length() > 100 ? texto.substring(0, 100) : texto;
    }
}
