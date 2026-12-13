package pe.edu.unamba.leeycomprende.service.impl;

import pe.edu.unamba.leeycomprende.dto.request.CrearEvaluacionRequest;
import pe.edu.unamba.leeycomprende.dto.request.RespuestaRequest;
import pe.edu.unamba.leeycomprende.dto.request.RevisarCriticaRequest;
import pe.edu.unamba.leeycomprende.dto.response.EvaluacionResponse;
import pe.edu.unamba.leeycomprende.entity.EstadoEvaluacion;
import pe.edu.unamba.leeycomprende.entity.Evaluacion;
import pe.edu.unamba.leeycomprende.entity.NivelComprension;
import pe.edu.unamba.leeycomprende.entity.Pregunta;
import pe.edu.unamba.leeycomprende.entity.RespuestaDetalle;
import pe.edu.unamba.leeycomprende.entity.Rol;
import pe.edu.unamba.leeycomprende.entity.TipoPregunta;
import pe.edu.unamba.leeycomprende.entity.Usuario;
import pe.edu.unamba.leeycomprende.exception.RecursoNoEncontradoException;
import pe.edu.unamba.leeycomprende.exception.ReglaNegocioException;
import pe.edu.unamba.leeycomprende.mapper.EvaluacionMapper;
import pe.edu.unamba.leeycomprende.repository.EvaluacionRepository;
import pe.edu.unamba.leeycomprende.repository.LecturaRepository;
import pe.edu.unamba.leeycomprende.repository.PreguntaRepository;
import pe.edu.unamba.leeycomprende.repository.RespuestaDetalleRepository;
import pe.edu.unamba.leeycomprende.repository.UsuarioRepository;
import pe.edu.unamba.leeycomprende.service.EvaluacionService;
import pe.edu.unamba.leeycomprende.specification.EvaluacionSpecification;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class EvaluacionServiceImpl implements EvaluacionService {
    private static final BigDecimal NOTA_MAXIMA = new BigDecimal("20.00");

    private final EvaluacionRepository evaluacionRepository;
    private final LecturaRepository lecturaRepository;
    private final PreguntaRepository preguntaRepository;
    private final RespuestaDetalleRepository respuestaRepository;
    private final UsuarioRepository usuarioRepository;
    private final EvaluacionMapper evaluacionMapper;

    public EvaluacionServiceImpl(EvaluacionRepository evaluacionRepository,
                                 LecturaRepository lecturaRepository,
                                 PreguntaRepository preguntaRepository,
                                 RespuestaDetalleRepository respuestaRepository,
                                 UsuarioRepository usuarioRepository,
                                 EvaluacionMapper evaluacionMapper) {
        this.evaluacionRepository = evaluacionRepository;
        this.lecturaRepository = lecturaRepository;
        this.preguntaRepository = preguntaRepository;
        this.respuestaRepository = respuestaRepository;
        this.usuarioRepository = usuarioRepository;
        this.evaluacionMapper = evaluacionMapper;
    }

    @Override
    @Transactional
    public EvaluacionResponse crear(CrearEvaluacionRequest request, String estudianteUsername) {
        Usuario estudiante = usuarioRepository.findByUsername(estudianteUsername)
                .orElseThrow(() -> new RecursoNoEncontradoException("No se encontró el estudiante"));
        if (estudiante.getRol() != Rol.ESTUDIANTE) {
            throw new ReglaNegocioException("Solo los estudiantes pueden rendir evaluaciones");
        }
        var lectura = lecturaRepository.findById(request.lecturaId())
                .orElseThrow(() -> new RecursoNoEncontradoException("No se encontró la lectura solicitada"));
        if (!Boolean.TRUE.equals(lectura.getActivo()) || !lectura.getGrado().equals(estudiante.getGrado())) {
            throw new ReglaNegocioException("La lectura no está disponible para el grado del estudiante");
        }
        List<Pregunta> preguntas = preguntaRepository.findByLecturaIdOrderById(lectura.getId());
        Map<Long, RespuestaRequest> respuestasPorPregunta = indexarRespuestas(request.respuestas());
        validarCobertura(preguntas, respuestasPorPregunta);

        Evaluacion evaluacion = new Evaluacion();
        evaluacion.setEstudiante(estudiante);
        evaluacion.setLectura(lectura);
        List<RespuestaDetalle> detalles = preguntas.stream()
                .map(pregunta -> calificarRespuesta(pregunta, respuestasPorPregunta.get(pregunta.getId()), evaluacion))
                .toList();
        evaluacion.setRespuestas(new ArrayList<>(detalles));
        if (detalles.stream().anyMatch(detalle -> detalle.getEsCorrecta() == null)) {
            evaluacion.setEstado(EstadoEvaluacion.PENDIENTE_REVISION);
        }
        recalcularPuntajes(evaluacion);
        return evaluacionMapper.toResponse(evaluacionRepository.save(evaluacion));
    }

    @Override
    @Transactional
    public EvaluacionResponse revisarCritica(Long id, RevisarCriticaRequest request) {
        Evaluacion evaluacion = buscarEntidad(id);
        if (evaluacion.getEstado() != EstadoEvaluacion.PENDIENTE_REVISION) {
            throw new ReglaNegocioException("La evaluación no tiene respuestas pendientes de revisión");
        }
        Map<Long, RespuestaDetalle> detallesPorId = new HashMap<>();
        evaluacion.getRespuestas().forEach(respuesta -> detallesPorId.put(respuesta.getId(), respuesta));
        for (var revision : request.respuestas()) {
            RespuestaDetalle detalle = detallesPorId.get(revision.respuestaId());
            validarRevision(detalle, revision.puntajeObtenido());
            detalle.setPuntajeObtenido(revision.puntajeObtenido());
            detalle.setEsCorrecta(revision.puntajeObtenido().compareTo(detalle.getPregunta().getPuntaje()) == 0);
            detalle.setComentarioDocente(revision.comentarioDocente());
        }
        if (request.retroalimentacion() != null) {
            evaluacion.setRetroalimentacion(request.retroalimentacion().trim());
        }
        boolean quedanRespuestas = evaluacion.getRespuestas().stream()
                .anyMatch(respuesta -> respuesta.getPregunta().getTipoPregunta() == TipoPregunta.ABIERTA
                        && respuesta.getEsCorrecta() == null);
        evaluacion.setEstado(quedanRespuestas
                ? EstadoEvaluacion.PENDIENTE_REVISION : EstadoEvaluacion.COMPLETA);
        recalcularPuntajes(evaluacion);
        evaluacion.getRespuestas().forEach(respuestaRepository::save);
        return evaluacionMapper.toResponse(evaluacionRepository.save(evaluacion));
    }

    @Override
    @Transactional(readOnly = true)
    public List<EvaluacionResponse> buscar(Integer grado, Long lecturaId, Long estudianteId, EstadoEvaluacion estado) {
        return evaluacionRepository.findAll(
                        EvaluacionSpecification.conFiltros(grado, lecturaId, estudianteId, estado),
                        Sort.by(Sort.Direction.DESC, "fechaEvaluacion"))
                .stream().map(evaluacionMapper::toResponse).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public EvaluacionResponse obtener(Long id) {
        return evaluacionMapper.toResponse(buscarEntidad(id));
    }

    private Evaluacion buscarEntidad(Long id) {
        return evaluacionRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("No se encontró la evaluación solicitada"));
    }

    private Map<Long, RespuestaRequest> indexarRespuestas(List<RespuestaRequest> respuestas) {
        Map<Long, RespuestaRequest> indexadas = new HashMap<>();
        for (RespuestaRequest respuesta : respuestas) {
            if (indexadas.putIfAbsent(respuesta.preguntaId(), respuesta) != null) {
                throw new ReglaNegocioException("No se permiten respuestas duplicadas para una pregunta");
            }
        }
        return indexadas;
    }

    private void validarCobertura(List<Pregunta> preguntas, Map<Long, RespuestaRequest> respuestas) {
        boolean todasIncluidas = preguntas.size() == respuestas.size()
                && preguntas.stream().allMatch(pregunta -> respuestas.containsKey(pregunta.getId()));
        if (!todasIncluidas) {
            throw new ReglaNegocioException("Debe responder exactamente todas las preguntas de la lectura");
        }
        if (preguntas.isEmpty()) {
            throw new ReglaNegocioException("La lectura no tiene preguntas configuradas");
        }
    }

    private RespuestaDetalle calificarRespuesta(Pregunta pregunta, RespuestaRequest entrada, Evaluacion evaluacion) {
        RespuestaDetalle detalle = new RespuestaDetalle();
        detalle.setEvaluacion(evaluacion);
        detalle.setPregunta(pregunta);
        detalle.setRespuestaEstudiante(entrada.respuesta() == null ? null : entrada.respuesta().trim());
        detalle.setPuntajeObtenido(BigDecimal.ZERO);
        if (pregunta.getTipoPregunta() == TipoPregunta.OBJETIVA) {
            boolean correcta = entrada.respuesta() != null
                    && pregunta.getRespuestaCorrecta().equalsIgnoreCase(entrada.respuesta().trim());
            detalle.setEsCorrecta(correcta);
            if (correcta) {
                detalle.setPuntajeObtenido(pregunta.getPuntaje());
            }
        } else {
            if (entrada.respuesta() == null || entrada.respuesta().isBlank()) {
                throw new ReglaNegocioException("Las respuestas abiertas no pueden estar vacías");
            }
            detalle.setEsCorrecta(null);
        }
        return detalle;
    }

    private void validarRevision(RespuestaDetalle detalle, BigDecimal puntaje) {
        if (detalle == null || detalle.getPregunta().getTipoPregunta() != TipoPregunta.ABIERTA
                || detalle.getEsCorrecta() != null) {
            throw new ReglaNegocioException("La respuesta indicada no es una respuesta abierta pendiente");
        }
        if (puntaje.compareTo(detalle.getPregunta().getPuntaje()) > 0) {
            throw new ReglaNegocioException("El puntaje asignado supera el puntaje máximo de la pregunta");
        }
    }

    private void recalcularPuntajes(Evaluacion evaluacion) {
        BigDecimal literal = puntajePorNivel(evaluacion, NivelComprension.LITERAL);
        BigDecimal inferencial = puntajePorNivel(evaluacion, NivelComprension.INFERENCIAL);
        BigDecimal critica = puntajePorNivel(evaluacion, NivelComprension.CRITICA);
        BigDecimal obtenido = literal.add(inferencial).add(critica);
        BigDecimal maximo = evaluacion.getRespuestas().stream()
                .map(respuesta -> respuesta.getPregunta().getPuntaje())
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal nota = obtenido.multiply(NOTA_MAXIMA).divide(maximo, 2, RoundingMode.HALF_UP);
        evaluacion.setPuntajeLiteral(literal);
        evaluacion.setPuntajeInferencial(inferencial);
        evaluacion.setPuntajeCritica(critica);
        evaluacion.setNotaVigesimal(nota.min(NOTA_MAXIMA));
    }

    private BigDecimal puntajePorNivel(Evaluacion evaluacion, NivelComprension nivel) {
        return evaluacion.getRespuestas().stream()
                .filter(respuesta -> respuesta.getPregunta().getNivelComprension() == nivel)
                .map(RespuestaDetalle::getPuntajeObtenido)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }
}
