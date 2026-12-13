package pe.edu.unamba.leeycomprende.service.portal;

import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pe.edu.unamba.leeycomprende.dto.portal.PortalDto;
import pe.edu.unamba.leeycomprende.entity.Dificultad;
import pe.edu.unamba.leeycomprende.entity.Lectura;
import pe.edu.unamba.leeycomprende.specification.LecturaSpecification;
import pe.edu.unamba.leeycomprende.entity.Pregunta;
import pe.edu.unamba.leeycomprende.entity.Usuario;
import pe.edu.unamba.leeycomprende.security.AlcanceDocente;
import pe.edu.unamba.leeycomprende.exception.RecursoNoEncontradoException;
import pe.edu.unamba.leeycomprende.exception.ReglaNegocioException;
import pe.edu.unamba.leeycomprende.repository.LecturaRepository;
import pe.edu.unamba.leeycomprende.repository.PreguntaRepository;
import pe.edu.unamba.leeycomprende.repository.RespuestaDetalleRepository;
import pe.edu.unamba.leeycomprende.repository.UsuarioRepository;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class LecturaPortalService {

    private final LecturaRepository lecturaRepository;
    private final PreguntaRepository preguntaRepository;
    private final RespuestaDetalleRepository respuestaDetalleRepository;
    private final UsuarioRepository usuarioRepository;

    public LecturaPortalService(LecturaRepository lecturaRepository, PreguntaRepository preguntaRepository,
                                RespuestaDetalleRepository respuestaDetalleRepository,
                                UsuarioRepository usuarioRepository) {
        this.lecturaRepository = lecturaRepository;
        this.preguntaRepository = preguntaRepository;
        this.respuestaDetalleRepository = respuestaDetalleRepository;
        this.usuarioRepository = usuarioRepository;
    }

    /** @param incluirRespuestas false para estudiantes: no se envía la respuesta correcta. */
    @Transactional(readOnly = true)
    public List<PortalDto.Lectura> listar(boolean incluirRespuestas) {
        return listar(incluirRespuestas, null, null, null);
    }

    /**
     * Lista las lecturas activas aplicando filtros opcionales.
     * La consulta se arma con Criteria de JPA (LecturaSpecification): cada filtro
     * que llega se convierte en un predicado y los nulos se ignoran.
     */
    @Transactional(readOnly = true)
    public List<PortalDto.Lectura> listar(boolean incluirRespuestas, Integer grado, String area, String dificultad) {
        Dificultad filtroDificultad = dificultad == null || dificultad.isBlank()
                ? null : PortalMapper.dificultadBd(dificultad.trim().toUpperCase());
        Specification<Lectura> filtros = LecturaSpecification.conFiltros(grado, area, filtroDificultad, true);
        return lecturaRepository.findAll(filtros, Sort.by("grado", "id")).stream()
                .map(l -> aDto(l, incluirRespuestas)).toList();
    }

    @Transactional(readOnly = true)
    public PortalDto.Lectura obtener(Long id, boolean incluirRespuestas) {
        return aDto(buscarActiva(id), incluirRespuestas);
    }

    @Transactional
    public PortalDto.Lectura crear(PortalDto.Lectura dto, String usernameDocente) {
        Usuario docente = usuarioRepository.findByUsername(usernameDocente)
                .orElseThrow(() -> new RecursoNoEncontradoException("Docente no encontrado"));
        AlcanceDocente.verificar(docente, dto.grado());
        Lectura lectura = new Lectura();
        lectura.setDocente(docente);
        lectura.setActivo(true);
        aplicarDatos(dto, lectura);
        Lectura guardada = lecturaRepository.save(lectura);
        for (PortalDto.Pregunta p : dto.preguntas()) {
            Pregunta pregunta = new Pregunta();
            pregunta.setLectura(guardada);
            PortalMapper.aplicarPregunta(p, pregunta);
            preguntaRepository.save(pregunta);
        }
        return aDto(guardada, true);
    }

    @Transactional
    public PortalDto.Lectura actualizar(Long id, PortalDto.Lectura dto, String username) {
        Lectura lectura = buscarActiva(id);
        Usuario solicitante = solicitante(username);
        AlcanceDocente.verificar(solicitante, (int) lectura.getGrado());
        AlcanceDocente.verificar(solicitante, dto.grado());
        aplicarDatos(dto, lectura);
        Map<Long, Pregunta> existentes = preguntaRepository.findByLecturaIdOrderById(id).stream()
                .collect(Collectors.toMap(Pregunta::getId, Function.identity()));
        Set<Long> conservadas = new HashSet<>();
        for (PortalDto.Pregunta p : dto.preguntas()) {
            Pregunta pregunta = p.id() != null ? existentes.get(p.id()) : null;
            if (pregunta == null) {
                pregunta = new Pregunta();
                pregunta.setLectura(lectura);
            } else {
                conservadas.add(pregunta.getId());
            }
            PortalMapper.aplicarPregunta(p, pregunta);
            preguntaRepository.save(pregunta);
        }
        for (Pregunta eliminada : existentes.values()) {
            if (conservadas.contains(eliminada.getId())) {
                continue;
            }
            if (respuestaDetalleRepository.existsByPreguntaId(eliminada.getId())) {
                throw new ReglaNegocioException("No se puede quitar la pregunta «" + eliminada.getEnunciado()
                        + "» porque ya tiene respuestas de estudiantes.");
            }
            lectura.getPreguntas().remove(eliminada);
            preguntaRepository.delete(eliminada);
        }
        return aDto(lectura, true);
    }

    /** Baja lógica: las evaluaciones ya rendidas conservan su lectura. */
    @Transactional
    public void eliminar(Long id, String username) {
        Lectura lectura = buscarActiva(id);
        AlcanceDocente.verificar(solicitante(username), (int) lectura.getGrado());
        lectura.setActivo(false);
    }

    private Usuario solicitante(String username) {
        return usuarioRepository.findByUsername(username)
                .orElseThrow(() -> new RecursoNoEncontradoException("Usuario no encontrado"));
    }

    private void aplicarDatos(PortalDto.Lectura dto, Lectura lectura) {
        if (dto.preguntas().isEmpty()) {
            throw new ReglaNegocioException("La lectura debe tener al menos una pregunta.");
        }
        lectura.setTitulo(dto.titulo().trim());
        lectura.setAreaTematica(dto.area().trim());
        lectura.setDificultad(PortalMapper.dificultadBd(dto.dificultad()));
        lectura.setGrado(dto.grado().byteValue());
        lectura.setContenido(dto.texto().trim());
    }

    private Lectura buscarActiva(Long id) {
        return lecturaRepository.findById(id)
                .filter(l -> Boolean.TRUE.equals(l.getActivo()))
                .orElseThrow(() -> new RecursoNoEncontradoException("La lectura solicitada no existe."));
    }

    private PortalDto.Lectura aDto(Lectura lectura, boolean incluirRespuestas) {
        return PortalMapper.lectura(lectura, preguntaRepository.findByLecturaIdOrderById(lectura.getId()),
                incluirRespuestas);
    }
}
