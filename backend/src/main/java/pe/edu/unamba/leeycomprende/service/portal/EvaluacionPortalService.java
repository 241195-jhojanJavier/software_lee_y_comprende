package pe.edu.unamba.leeycomprende.service.portal;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pe.edu.unamba.leeycomprende.dto.portal.PortalDto;
import pe.edu.unamba.leeycomprende.entity.EstadoEvaluacion;
import pe.edu.unamba.leeycomprende.entity.EstudianteInsignia;
import pe.edu.unamba.leeycomprende.entity.Evaluacion;
import pe.edu.unamba.leeycomprende.entity.Insignia;
import pe.edu.unamba.leeycomprende.entity.Lectura;
import pe.edu.unamba.leeycomprende.entity.NivelComprension;
import pe.edu.unamba.leeycomprende.entity.Pregunta;
import pe.edu.unamba.leeycomprende.entity.RespuestaDetalle;
import pe.edu.unamba.leeycomprende.entity.Rol;
import pe.edu.unamba.leeycomprende.entity.TipoPregunta;
import pe.edu.unamba.leeycomprende.entity.Usuario;
import pe.edu.unamba.leeycomprende.security.AlcanceDocente;
import pe.edu.unamba.leeycomprende.exception.RecursoNoEncontradoException;
import pe.edu.unamba.leeycomprende.exception.ReglaNegocioException;
import pe.edu.unamba.leeycomprende.repository.EstudianteInsigniaRepository;
import pe.edu.unamba.leeycomprende.repository.EvaluacionRepository;
import pe.edu.unamba.leeycomprende.repository.InsigniaRepository;
import pe.edu.unamba.leeycomprende.repository.LecturaRepository;
import pe.edu.unamba.leeycomprende.repository.PreguntaRepository;
import pe.edu.unamba.leeycomprende.repository.RespuestaDetalleRepository;
import pe.edu.unamba.leeycomprende.repository.UsuarioRepository;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class EvaluacionPortalService {

    private static final Set<Double> PUNTAJES_CRITICOS = Set.of(0.0, 0.5, 1.0);

    private final EvaluacionRepository evaluacionRepository;
    private final LecturaRepository lecturaRepository;
    private final PreguntaRepository preguntaRepository;
    private final RespuestaDetalleRepository respuestaDetalleRepository;
    private final UsuarioRepository usuarioRepository;
    private final InsigniaRepository insigniaRepository;
    private final EstudianteInsigniaRepository estudianteInsigniaRepository;
    private final LecturaOralPortalService lecturaOralPortalService;

    public EvaluacionPortalService(EvaluacionRepository evaluacionRepository, LecturaRepository lecturaRepository,
                                   PreguntaRepository preguntaRepository,
                                   RespuestaDetalleRepository respuestaDetalleRepository,
                                   UsuarioRepository usuarioRepository, InsigniaRepository insigniaRepository,
                                   EstudianteInsigniaRepository estudianteInsigniaRepository,
                                   LecturaOralPortalService lecturaOralPortalService) {
        this.evaluacionRepository = evaluacionRepository;
        this.lecturaRepository = lecturaRepository;
        this.preguntaRepository = preguntaRepository;
        this.respuestaDetalleRepository = respuestaDetalleRepository;
        this.usuarioRepository = usuarioRepository;
        this.insigniaRepository = insigniaRepository;
        this.estudianteInsigniaRepository = estudianteInsigniaRepository;
        this.lecturaOralPortalService = lecturaOralPortalService;
    }

    @Transactional
    public PortalDto.Resultado evaluar(PortalDto.EnvioRespuestas envio, String username) {
        Usuario estudiante = usuario(username);
        if (!estudiante.getId().equals(envio.estudianteId())) {
            throw new AccessDeniedException("Solo puedes enviar tus propias respuestas.");
        }
        Lectura lectura = lecturaRepository.findById(envio.lecturaId())
                .filter(l -> Boolean.TRUE.equals(l.getActivo()))
                .orElseThrow(() -> new RecursoNoEncontradoException("La lectura solicitada no existe."));
        if (estudiante.getGrado() != null && !estudiante.getGrado().equals(lectura.getGrado())) {
            throw new AccessDeniedException("Solo puedes resolver lecturas de tu grado.");
        }
        List<Pregunta> preguntas = preguntaRepository.findByLecturaIdOrderById(lectura.getId());
        Map<Long, PortalDto.RespuestaPregunta> respuestas = envio.respuestas().stream()
                .collect(Collectors.toMap(PortalDto.RespuestaPregunta::preguntaId, Function.identity(), (a, b) -> b));

        Evaluacion evaluacion = new Evaluacion();
        evaluacion.setEstudiante(estudiante);
        evaluacion.setLectura(lectura);
        for (Pregunta pregunta : preguntas) {
            evaluacion.getRespuestas().add(calificar(evaluacion, pregunta, respuestas.get(pregunta.getId())));
        }
        recalcular(evaluacion);
        // Reintentar una lectura solo suma puntos si mejora la mejor nota anterior.
        int mejorAnterior = mejorPuntaje(evaluacionRepository
                .findByEstudianteIdAndLecturaId(estudiante.getId(), lectura.getId()));
        evaluacion = evaluacionRepository.save(evaluacion);

        int nota = notaEntera(evaluacion);
        int puntosGanados = Math.max(0, PortalMapper.puntosPorNota(nota) - mejorAnterior);
        estudiante.setPuntos(estudiante.getPuntos() + puntosGanados);
        boolean tieneCritica = preguntas.stream()
                .anyMatch(p -> p.getNivelComprension() == NivelComprension.CRITICA);
        List<PortalDto.Insignia> nuevas = otorgarInsignias(estudiante, nota, tieneCritica);
        return PortalMapper.resultado(evaluacion, puntosGanados, nuevas);
    }

    @Transactional(readOnly = true)
    public PortalDto.Resultado obtener(Long id, String username) {
        Evaluacion evaluacion = evaluacionRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("El resultado no existe."));
        verificarAcceso(usuario(username), evaluacion.getEstudiante().getId());
        List<Evaluacion> intentos = evaluacionRepository.findByEstudianteIdAndLecturaId(
                evaluacion.getEstudiante().getId(), evaluacion.getLectura().getId());
        return PortalMapper.resultado(evaluacion, puntosDelIntento(evaluacion, intentos), List.of());
    }

    @Transactional(readOnly = true)
    public List<PortalDto.Resultado> historial(Long estudianteId, String username) {
        verificarAcceso(usuario(username), estudianteId);
        List<Evaluacion> evaluaciones = evaluacionRepository
                .findByEstudianteIdOrderByFechaEvaluacionDesc(estudianteId);
        return evaluaciones.stream()
                .map(e -> PortalMapper.resultado(e, puntosDelIntento(e, evaluaciones), List.of()))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<PortalDto.RespuestaCriticaPendiente> criticasPendientes(String username) {
        Integer grado = AlcanceDocente.gradoPermitido(usuario(username));
        return respuestaDetalleRepository
                .findByPreguntaNivelComprensionAndEsCorrectaIsNullOrderByIdAsc(NivelComprension.CRITICA).stream()
                .map(r -> {
                    Evaluacion evaluacion = r.getEvaluacion();
                    Usuario estudiante = evaluacion.getEstudiante();
                    return new PortalDto.RespuestaCriticaPendiente(r.getId(), evaluacion.getId(),
                            PortalMapper.nombreCompleto(estudiante), PortalMapper.grado(estudiante.getGrado()),
                            evaluacion.getLectura().getTitulo(), r.getPregunta().getEnunciado(),
                            r.getRespuestaEstudiante() == null ? "" : r.getRespuestaEstudiante());
                })
                .filter(p -> grado == null || grado.equals(p.grado()))
                .toList();
    }

    @Transactional
    public void revisarCritica(Long respuestaId, PortalDto.RevisionCritica revision, String username) {
        if (!PUNTAJES_CRITICOS.contains(revision.puntaje())) {
            throw new ReglaNegocioException("El puntaje debe ser 0, 0.5 o 1.");
        }
        RespuestaDetalle respuesta = respuestaDetalleRepository.findById(respuestaId)
                .orElseThrow(() -> new RecursoNoEncontradoException("La respuesta no existe."));
        AlcanceDocente.verificar(usuario(username), PortalMapper.grado(respuesta.getEvaluacion().getEstudiante().getGrado()));
        if (!PortalMapper.pendiente(respuesta)) {
            throw new ReglaNegocioException("La respuesta ya fue revisada o no existe.");
        }
        Evaluacion evaluacion = respuesta.getEvaluacion();
        Long evaluacionId = evaluacion.getId();
        int mejorDeOtros = mejorPuntaje(evaluacionRepository
                .findByEstudianteIdAndLecturaId(evaluacion.getEstudiante().getId(), evaluacion.getLectura().getId())
                .stream().filter(e -> !e.getId().equals(evaluacionId)).toList());
        int puntosAntes = Math.max(mejorDeOtros, PortalMapper.puntosPorNota(notaEntera(evaluacion)));

        BigDecimal puntajePregunta = respuesta.getPregunta().getPuntaje();
        respuesta.setPuntajeObtenido(puntajePregunta.multiply(BigDecimal.valueOf(revision.puntaje()))
                .setScale(2, RoundingMode.HALF_UP));
        respuesta.setEsCorrecta(revision.puntaje() > 0);
        String comentario = revision.comentario() == null ? "" : revision.comentario().trim();
        respuesta.setComentarioDocente(comentario.isEmpty() ? null : comentario);
        recalcular(evaluacion);

        Usuario estudiante = evaluacion.getEstudiante();
        int diferencia = Math.max(mejorDeOtros, PortalMapper.puntosPorNota(notaEntera(evaluacion))) - puntosAntes;
        estudiante.setPuntos(Math.max(0, estudiante.getPuntos() + diferencia));
    }

    @Transactional(readOnly = true)
    public List<PortalDto.RegistroSeguimiento> seguimiento(String username) {
        Integer gradoPermitido = AlcanceDocente.gradoPermitido(usuario(username));
        Map<Long, List<Evaluacion>> porEstudiante = evaluacionRepository.findAll().stream()
                .collect(Collectors.groupingBy(e -> e.getEstudiante().getId(), LinkedHashMap::new, Collectors.toList()));
        Map<Long, LecturaOralPortalService.ResumenOral> orales = lecturaOralPortalService.resumenPorEstudiante();
        LecturaOralPortalService.ResumenOral sinOrales = new LecturaOralPortalService.ResumenOral(0, null);
        return usuarioRepository.findByRolAndActivoTrueOrderByGradoAscNombresAscApellidosAsc(Rol.ESTUDIANTE).stream()
                .filter(e -> gradoPermitido == null || gradoPermitido.equals(PortalMapper.grado(e.getGrado())))
                .map(estudiante -> {
                    List<Evaluacion> evaluaciones = porEstudiante.getOrDefault(estudiante.getId(), List.of());
                    double promedio = evaluaciones.stream().mapToInt(this::notaEntera).average().orElse(0);
                    List<RespuestaDetalle> todas = evaluaciones.stream()
                            .flatMap(e -> e.getRespuestas().stream()).toList();
                    LecturaOralPortalService.ResumenOral oral = orales.getOrDefault(estudiante.getId(), sinOrales);
                    return new PortalDto.RegistroSeguimiento(estudiante.getId(),
                            PortalMapper.nombreCompleto(estudiante), PortalMapper.grado(estudiante.getGrado()),
                            evaluaciones.size(), PortalMapper.redondear(promedio, 1),
                            PortalMapper.desglose(todas, true), oral.lecturas(), oral.precision());
                }).toList();
    }

    // ---------- Privados ----------
    private RespuestaDetalle calificar(Evaluacion evaluacion, Pregunta pregunta, PortalDto.RespuestaPregunta dto) {
        RespuestaDetalle detalle = new RespuestaDetalle();
        detalle.setEvaluacion(evaluacion);
        detalle.setPregunta(pregunta);
        if (pregunta.getTipoPregunta() == TipoPregunta.ABIERTA) {
            String texto = dto == null || dto.texto() == null ? "" : dto.texto().trim();
            detalle.setRespuestaEstudiante(texto);
            if (pregunta.getNivelComprension() != NivelComprension.CRITICA) {
                // Pregunta abierta no crítica (datos antiguos): sin corrección automática posible.
                detalle.setEsCorrecta(false);
            }
            return detalle;
        }
        Integer opcion = dto == null ? null : dto.opcion();
        String letra = opcion != null && opcion >= 0 && opcion < 4 ? String.valueOf((char) ('A' + opcion)) : null;
        boolean correcta = letra != null && letra.equals(pregunta.getRespuestaCorrecta());
        detalle.setRespuestaEstudiante(letra);
        detalle.setEsCorrecta(correcta);
        detalle.setPuntajeObtenido(correcta ? pregunta.getPuntaje() : BigDecimal.ZERO);
        return detalle;
    }

    /** Recalcula nota, puntajes por nivel, estado y retroalimentación a partir de las respuestas. */
    private void recalcular(Evaluacion evaluacion) {
        List<PortalDto.DesgloseNivel> desglose = PortalMapper.desglose(evaluacion.getRespuestas(), true);
        Map<String, Double> correctas = desglose.stream()
                .collect(Collectors.toMap(PortalDto.DesgloseNivel::tipo, PortalDto.DesgloseNivel::correctas));
        evaluacion.setPuntajeLiteral(decimal(correctas.get("LITERAL")));
        evaluacion.setPuntajeInferencial(decimal(correctas.get("INFERENCIAL")));
        evaluacion.setPuntajeCritica(decimal(correctas.get("CRITICA")));
        List<PortalDto.DesgloseNivel> evaluados = desglose.stream().filter(d -> d.total() > 0).toList();
        evaluacion.setNotaVigesimal(BigDecimal.valueOf(PortalMapper.calcularNota(evaluados)).setScale(2));
        boolean pendiente = evaluados.stream().anyMatch(d -> d.pendientes() > 0);
        evaluacion.setEstado(pendiente ? EstadoEvaluacion.PENDIENTE_REVISION : EstadoEvaluacion.COMPLETA);
        evaluacion.setRetroalimentacion(String.join("\n",
                PortalMapper.retroalimentar(evaluados, evaluacion.getRespuestas())));
    }

    private List<PortalDto.Insignia> otorgarInsignias(Usuario estudiante, int nota, boolean tieneCritica) {
        long total = evaluacionRepository.countByEstudianteId(estudiante.getId());
        Map<String, Boolean> candidatas = new LinkedHashMap<>();
        candidatas.put("PRIMERA_LECTURA", total >= 1);
        candidatas.put("NOTA_PERFECTA", nota == 20);
        candidatas.put("LECTOR_CONSTANTE", total >= 5);
        candidatas.put("MENTE_CRITICA", tieneCritica);
        candidatas.put("PENSADOR_CRITICO", tieneCritica);
        List<PortalDto.Insignia> nuevas = new ArrayList<>();
        candidatas.forEach((codigo, cumple) -> {
            if (!cumple) {
                return;
            }
            insigniaRepository.findByCodigoAndActivaTrue(codigo)
                    .filter(i -> !estudianteInsigniaRepository.existsByEstudianteIdAndInsigniaId(
                            estudiante.getId(), i.getId()))
                    .ifPresent(insignia -> {
                        EstudianteInsignia obtenida = new EstudianteInsignia();
                        obtenida.setEstudiante(estudiante);
                        obtenida.setInsignia(insignia);
                        estudianteInsigniaRepository.save(obtenida);
                        nuevas.add(PortalMapper.insignia(insignia));
                    });
        });
        return nuevas;
    }

    private int mejorPuntaje(List<Evaluacion> evaluaciones) {
        return evaluaciones.stream()
                .mapToInt(e -> PortalMapper.puntosPorNota(notaEntera(e)))
                .max().orElse(0);
    }

    /** Puntos que sumó un intento: lo que mejoró respecto a los intentos previos de la misma lectura. */
    private int puntosDelIntento(Evaluacion intento, List<Evaluacion> evaluaciones) {
        List<Evaluacion> previos = evaluaciones.stream()
                .filter(e -> e.getLectura().getId().equals(intento.getLectura().getId()))
                .filter(e -> e.getId() < intento.getId())
                .toList();
        return Math.max(0, PortalMapper.puntosPorNota(notaEntera(intento)) - mejorPuntaje(previos));
    }

    private void verificarAcceso(Usuario solicitante, Long estudianteId) {
        if (solicitante.getRol() == Rol.ESTUDIANTE && !solicitante.getId().equals(estudianteId)) {
            throw new AccessDeniedException("Solo puedes ver tus propios resultados.");
        }
        if (solicitante.getRol() == Rol.DOCENTE) {
            Usuario estudiante = usuarioRepository.findById(estudianteId)
                    .orElseThrow(() -> new RecursoNoEncontradoException("El estudiante no existe."));
            AlcanceDocente.verificar(solicitante, PortalMapper.grado(estudiante.getGrado()));
        }
    }

    private Usuario usuario(String username) {
        return usuarioRepository.findByUsername(username)
                .orElseThrow(() -> new RecursoNoEncontradoException("Usuario no encontrado"));
    }

    private int notaEntera(Evaluacion evaluacion) {
        return evaluacion.getNotaVigesimal().setScale(0, RoundingMode.HALF_UP).intValue();
    }

    private static BigDecimal decimal(Double valor) {
        return BigDecimal.valueOf(valor == null ? 0 : valor).setScale(2, RoundingMode.HALF_UP);
    }
}
