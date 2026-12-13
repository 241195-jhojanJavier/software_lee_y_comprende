package pe.edu.unamba.leeycomprende.service.portal;

import org.springframework.data.domain.Sort;
import pe.edu.unamba.leeycomprende.security.KeycloakClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pe.edu.unamba.leeycomprende.dto.portal.PortalDto;
import pe.edu.unamba.leeycomprende.entity.EstadoEvaluacion;
import pe.edu.unamba.leeycomprende.entity.Rol;
import pe.edu.unamba.leeycomprende.entity.Usuario;
import pe.edu.unamba.leeycomprende.exception.RecursoNoEncontradoException;
import pe.edu.unamba.leeycomprende.exception.ReglaNegocioException;
import pe.edu.unamba.leeycomprende.repository.EvaluacionRepository;
import pe.edu.unamba.leeycomprende.repository.LecturaRepository;
import pe.edu.unamba.leeycomprende.repository.UsuarioRepository;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.IntStream;

/** Vista general del sistema y gestión de cuentas para el superadministrador. */
@Service
public class AdministracionPortalService {

    private final UsuarioRepository usuarioRepository;
    private final LecturaRepository lecturaRepository;
    private final EvaluacionRepository evaluacionRepository;
    private final KeycloakClient keycloak;

    public AdministracionPortalService(UsuarioRepository usuarioRepository, LecturaRepository lecturaRepository,
                                       EvaluacionRepository evaluacionRepository, KeycloakClient keycloak) {
        this.usuarioRepository = usuarioRepository;
        this.lecturaRepository = lecturaRepository;
        this.evaluacionRepository = evaluacionRepository;
        this.keycloak = keycloak;
    }

    @Transactional(readOnly = true)
    public PortalDto.ResumenSistema resumen() {
        List<PortalDto.EstudiantesGrado> porGrado = IntStream.rangeClosed(1, 5)
                .mapToObj(g -> new PortalDto.EstudiantesGrado(g,
                        usuarioRepository.countByRolAndGradoAndActivoTrue(Rol.ESTUDIANTE, (byte) g)))
                .toList();
        Double promedio = evaluacionRepository.promedioNotas();
        return new PortalDto.ResumenSistema(
                usuarioRepository.countByRolAndActivoTrue(Rol.ESTUDIANTE),
                usuarioRepository.countByRolAndActivoTrue(Rol.DOCENTE),
                lecturaRepository.countByActivoTrue(),
                evaluacionRepository.count(),
                evaluacionRepository.countByEstado(EstadoEvaluacion.PENDIENTE_REVISION),
                promedio == null ? 0 : PortalMapper.redondear(promedio, 1),
                porGrado);
    }

    @Transactional(readOnly = true)
    public List<PortalDto.UsuarioSistema> usuarios() {
        Map<Long, Long> evaluaciones = new HashMap<>();
        for (Object[] fila : evaluacionRepository.contarPorEstudiante()) {
            evaluaciones.put((Long) fila[0], (Long) fila[1]);
        }
        return usuarioRepository.findAll(Sort.by("rol", "grado", "nombres", "apellidos")).stream()
                .map(u -> usuario(u, evaluaciones.getOrDefault(u.getId(), 0L)))
                .toList();
    }

    @Transactional
    public PortalDto.UsuarioSistema crearDocente(PortalDto.NuevoDocente nuevo) {
        String username = nuevo.usuario().trim();
        if (usuarioRepository.existsByUsername(username)) {
            throw new ReglaNegocioException("El nombre de usuario ya está registrado.");
        }
        Usuario docente = new Usuario();
        docente.setUsername(username);
        docente.setPasswordHash("KEYCLOAK");
        docente.setNombres(nuevo.nombres().trim());
        docente.setApellidos(nuevo.apellidos().trim());
        docente.setRol(Rol.DOCENTE);
        docente.setGrado(nuevo.grado().byteValue());
        docente.setActivo(true);
        Usuario guardado = usuarioRepository.save(docente);
        keycloak.crearUsuario(username, guardado.getNombres(), guardado.getApellidos(), nuevo.contrasena(),
                Rol.DOCENTE.name(), nuevo.grado());
        return usuario(guardado, 0);
    }

    @Transactional
    public void cambiarContrasena(Long id, PortalDto.CambioContrasena cambio) {
        Usuario usuario = buscar(id);
        keycloak.cambiarContrasena(usuario.getUsername(), cambio.contrasena());
    }

    @Transactional
    public PortalDto.UsuarioSistema cambiarEstado(Long id, PortalDto.CambioEstado cambio, String solicitante) {
        Usuario usuario = buscar(id);
        if (usuario.getUsername().equals(solicitante) && !cambio.activo()) {
            throw new ReglaNegocioException("No puedes desactivar tu propia cuenta.");
        }
        usuario.setActivo(cambio.activo());
        return usuario(usuario, evaluacionRepository.countByEstudianteId(usuario.getId()));
    }

    private Usuario buscar(Long id) {
        return usuarioRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("El usuario no existe."));
    }

    private static PortalDto.UsuarioSistema usuario(Usuario u, long evaluaciones) {
        return new PortalDto.UsuarioSistema(u.getId(), u.getUsername(), PortalMapper.nombreCompleto(u),
                u.getRol().name(), PortalMapper.grado(u.getGrado()), Boolean.TRUE.equals(u.getActivo()),
                u.getPuntos() == null ? 0 : u.getPuntos(), evaluaciones, u.getFechaCreacion());
    }
}
