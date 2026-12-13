package pe.edu.unamba.leeycomprende.service.impl;

import pe.edu.unamba.leeycomprende.dto.request.ActualizarLecturaRequest;
import pe.edu.unamba.leeycomprende.dto.request.LecturaRequest;
import pe.edu.unamba.leeycomprende.dto.request.PreguntaRequest;
import pe.edu.unamba.leeycomprende.dto.response.LecturaResponse;
import pe.edu.unamba.leeycomprende.entity.Dificultad;
import pe.edu.unamba.leeycomprende.entity.Lectura;
import pe.edu.unamba.leeycomprende.entity.Pregunta;
import pe.edu.unamba.leeycomprende.entity.Rol;
import pe.edu.unamba.leeycomprende.entity.TipoPregunta;
import pe.edu.unamba.leeycomprende.exception.RecursoNoEncontradoException;
import pe.edu.unamba.leeycomprende.exception.ReglaNegocioException;
import pe.edu.unamba.leeycomprende.mapper.LecturaMapper;
import pe.edu.unamba.leeycomprende.repository.LecturaRepository;
import pe.edu.unamba.leeycomprende.repository.PreguntaRepository;
import pe.edu.unamba.leeycomprende.repository.UsuarioRepository;
import pe.edu.unamba.leeycomprende.service.LecturaService;
import pe.edu.unamba.leeycomprende.specification.LecturaSpecification;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Stream;

@Service
public class LecturaServiceImpl implements LecturaService {
    private static final Set<String> OPCIONES_VALIDAS = Set.of("A", "B", "C", "D");

    private final LecturaRepository lecturaRepository;
    private final PreguntaRepository preguntaRepository;
    private final UsuarioRepository usuarioRepository;
    private final LecturaMapper lecturaMapper;

    public LecturaServiceImpl(LecturaRepository lecturaRepository, PreguntaRepository preguntaRepository,
                              UsuarioRepository usuarioRepository, LecturaMapper lecturaMapper) {
        this.lecturaRepository = lecturaRepository;
        this.preguntaRepository = preguntaRepository;
        this.usuarioRepository = usuarioRepository;
        this.lecturaMapper = lecturaMapper;
    }

    @Override
    @Transactional(readOnly = true)
    public List<LecturaResponse> buscar(Integer grado, String areaTematica, Dificultad dificultad, Boolean activo) {
        Boolean filtroActivo = activo == null ? Boolean.TRUE : activo;
        return lecturaRepository.findAll(
                        LecturaSpecification.conFiltros(grado, areaTematica, dificultad, filtroActivo),
                        Sort.by(Sort.Direction.DESC, "fechaCreacion"))
                .stream().map(lecturaMapper::toResponse).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public LecturaResponse obtener(Long id) {
        return lecturaMapper.toResponse(buscarEntidad(id));
    }

    @Override
    @Transactional
    public LecturaResponse crear(LecturaRequest request, String username) {
        var docente = usuarioRepository.findByUsername(username)
                .orElseThrow(() -> new RecursoNoEncontradoException("No se encontró el usuario docente"));
        if (docente.getRol() != Rol.DOCENTE && docente.getRol() != Rol.ADMINISTRADOR) {
            throw new ReglaNegocioException("Solo un docente puede registrar lecturas");
        }
        Lectura lectura = new Lectura();
        lectura.setTitulo(request.titulo().trim());
        lectura.setGrado(request.grado().byteValue());
        lectura.setAreaTematica(request.areaTematica().trim());
        lectura.setDificultad(request.dificultad());
        lectura.setContenido(request.contenido().trim());
        lectura.setDocente(docente);
        lectura.setActivo(true);
        Lectura guardada = lecturaRepository.save(lectura);
        List<Pregunta> preguntas = request.preguntas().stream()
                .map(pregunta -> crearPregunta(pregunta, guardada))
                .toList();
        guardada.setPreguntas(preguntaRepository.saveAll(preguntas));
        return lecturaMapper.toResponse(guardada);
    }

    @Override
    @Transactional
    public LecturaResponse actualizar(Long id, ActualizarLecturaRequest request, String username) {
        Lectura lectura = buscarEntidad(id);
        validarPropietario(lectura, username);
        lectura.setTitulo(request.titulo().trim());
        lectura.setGrado(request.grado().byteValue());
        lectura.setAreaTematica(request.areaTematica().trim());
        lectura.setDificultad(request.dificultad());
        lectura.setContenido(request.contenido().trim());
        return lecturaMapper.toResponse(lecturaRepository.save(lectura));
    }

    @Override
    @Transactional
    public void desactivar(Long id, String username) {
        Lectura lectura = buscarEntidad(id);
        validarPropietario(lectura, username);
        lectura.setActivo(false);
        lecturaRepository.save(lectura);
    }

    private Lectura buscarEntidad(Long id) {
        return lecturaRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("No se encontró la lectura solicitada"));
    }

    private Pregunta crearPregunta(PreguntaRequest request, Lectura lectura) {
        validarPregunta(request);
        Pregunta pregunta = new Pregunta();
        pregunta.setLectura(lectura);
        pregunta.setEnunciado(request.enunciado().trim());
        pregunta.setNivelComprension(request.nivelComprension());
        pregunta.setTipoPregunta(request.tipoPregunta());
        pregunta.setOpcionA(request.opcionA());
        pregunta.setOpcionB(request.opcionB());
        pregunta.setOpcionC(request.opcionC());
        pregunta.setOpcionD(request.opcionD());
        pregunta.setRespuestaCorrecta(request.respuestaCorrecta() == null
                ? null : request.respuestaCorrecta().trim().toUpperCase(Locale.ROOT));
        pregunta.setPuntaje(request.puntaje());
        return pregunta;
    }

    private void validarPregunta(PreguntaRequest request) {
        if (request.tipoPregunta() == TipoPregunta.OBJETIVA) {
            boolean opcionesCompletas = Stream.of(request.opcionA(), request.opcionB(), request.opcionC(),
                    request.opcionD()).allMatch(opcion -> opcion != null && !opcion.isBlank());
            String correcta = request.respuestaCorrecta() == null
                    ? "" : request.respuestaCorrecta().trim().toUpperCase(Locale.ROOT);
            if (!opcionesCompletas || !OPCIONES_VALIDAS.contains(correcta)) {
                throw new ReglaNegocioException("Las preguntas objetivas requieren cuatro opciones y una respuesta válida");
            }
        } else if (request.respuestaCorrecta() != null) {
            throw new ReglaNegocioException("Las preguntas abiertas no pueden definir una respuesta correcta");
        }
    }

    private void validarPropietario(Lectura lectura, String username) {
        var usuario = usuarioRepository.findByUsername(username)
                .orElseThrow(() -> new RecursoNoEncontradoException("No se encontró el usuario"));
        boolean esAdministrador = usuario.getRol() == Rol.ADMINISTRADOR;
        boolean esDocentePropietario = usuario.getRol() == Rol.DOCENTE
                && lectura.getDocente().getId().equals(usuario.getId());
        if (!esAdministrador && !esDocentePropietario) {
            throw new ReglaNegocioException("No tiene permiso para modificar esta lectura");
        }
    }
}
