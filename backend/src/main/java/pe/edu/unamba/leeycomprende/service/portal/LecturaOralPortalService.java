package pe.edu.unamba.leeycomprende.service.portal;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pe.edu.unamba.leeycomprende.dto.portal.PortalDto;
import pe.edu.unamba.leeycomprende.entity.Lectura;
import pe.edu.unamba.leeycomprende.entity.LecturaOral;
import pe.edu.unamba.leeycomprende.entity.Rol;
import pe.edu.unamba.leeycomprende.entity.Usuario;
import pe.edu.unamba.leeycomprende.exception.RecursoNoEncontradoException;
import pe.edu.unamba.leeycomprende.exception.ReglaNegocioException;
import pe.edu.unamba.leeycomprende.repository.LecturaOralRepository;
import pe.edu.unamba.leeycomprende.repository.LecturaRepository;
import pe.edu.unamba.leeycomprende.repository.UsuarioRepository;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** Lectura en voz alta: guarda el resultado del reconocimiento de voz y lo expone al docente. */
@Service
public class LecturaOralPortalService {

    /** Resumen por estudiante para el seguimiento: cantidad y promedio de precisión. */
    public record ResumenOral(int lecturas, Double precision) {
    }

    private final LecturaOralRepository lecturaOralRepository;
    private final LecturaRepository lecturaRepository;
    private final UsuarioRepository usuarioRepository;

    public LecturaOralPortalService(LecturaOralRepository lecturaOralRepository, LecturaRepository lecturaRepository,
                                    UsuarioRepository usuarioRepository) {
        this.lecturaOralRepository = lecturaOralRepository;
        this.lecturaRepository = lecturaRepository;
        this.usuarioRepository = usuarioRepository;
    }

    @Transactional
    public PortalDto.ResultadoLecturaOral registrar(PortalDto.EnvioLecturaOral envio, String username) {
        Usuario estudiante = usuario(username);
        if (estudiante.getRol() != Rol.ESTUDIANTE || !estudiante.getId().equals(envio.estudianteId())) {
            throw new AccessDeniedException("Solo puedes registrar tus propias lecturas en voz alta.");
        }
        Lectura lectura = lecturaRepository.findById(envio.lecturaId())
                .filter(l -> Boolean.TRUE.equals(l.getActivo()))
                .orElseThrow(() -> new RecursoNoEncontradoException("La lectura solicitada no existe."));
        if (estudiante.getGrado() != null && !estudiante.getGrado().equals(lectura.getGrado())) {
            throw new AccessDeniedException("Solo puedes leer en voz alta lecturas de tu grado.");
        }
        int total = envio.palabrasTotal();
        int correctas = envio.correctas();
        int aproximadas = envio.aproximadas();
        if (correctas + aproximadas > total) {
            throw new ReglaNegocioException("El conteo de palabras no es válido.");
        }
        int duracion = Math.max(1, envio.duracionSegundos());

        LecturaOral oral = new LecturaOral();
        oral.setEstudiante(estudiante);
        oral.setLectura(lectura);
        oral.setPalabrasTotal(total);
        oral.setPalabrasCorrectas(correctas);
        oral.setPalabrasAproximadas(aproximadas);
        oral.setPalabrasOmitidas(total - correctas - aproximadas);
        // El porcentaje se calcula en el servidor: las palabras mal vocalizadas valen la mitad.
        oral.setPrecisionLectura(BigDecimal.valueOf((correctas + aproximadas * 0.5) * 100.0 / total)
                .setScale(1, RoundingMode.HALF_UP).setScale(2, RoundingMode.HALF_UP));
        oral.setPalabrasPorMinuto((int) Math.round((correctas + aproximadas) * 60.0 / duracion));
        oral.setDuracionSegundos(duracion);
        return resultado(lecturaOralRepository.save(oral));
    }

    @Transactional(readOnly = true)
    public List<PortalDto.ResultadoLecturaOral> historial(Long estudianteId, String username) {
        Usuario solicitante = usuario(username);
        if (solicitante.getRol() == Rol.ESTUDIANTE && !solicitante.getId().equals(estudianteId)) {
            throw new AccessDeniedException("Solo puedes ver tus propias lecturas en voz alta.");
        }
        return lecturaOralRepository.findByEstudianteIdOrderByFechaLecturaAsc(estudianteId).stream()
                .map(LecturaOralPortalService::resultado)
                .toList();
    }

    /** Cantidad y promedio de precisión por estudiante (para el reporte de seguimiento). */
    @Transactional(readOnly = true)
    public Map<Long, ResumenOral> resumenPorEstudiante() {
        Map<Long, ResumenOral> resumen = new HashMap<>();
        for (Object[] fila : lecturaOralRepository.resumenPorEstudiante()) {
            Double promedio = fila[2] == null ? null : PortalMapper.redondear(((Number) fila[2]).doubleValue(), 1);
            resumen.put((Long) fila[0], new ResumenOral(((Number) fila[1]).intValue(), promedio));
        }
        return resumen;
    }

    static PortalDto.ResultadoLecturaOral resultado(LecturaOral oral) {
        return new PortalDto.ResultadoLecturaOral(oral.getId(), oral.getLectura().getId(),
                oral.getLectura().getTitulo(), oral.getEstudiante().getId(), oral.getPalabrasTotal(),
                oral.getPalabrasCorrectas(), oral.getPalabrasAproximadas(), oral.getPalabrasOmitidas(),
                oral.getDuracionSegundos(), oral.getPrecisionLectura().doubleValue(), oral.getPalabrasPorMinuto(),
                oral.getFechaLectura());
    }

    private Usuario usuario(String username) {
        return usuarioRepository.findByUsername(username)
                .orElseThrow(() -> new RecursoNoEncontradoException("Usuario no encontrado"));
    }
}
