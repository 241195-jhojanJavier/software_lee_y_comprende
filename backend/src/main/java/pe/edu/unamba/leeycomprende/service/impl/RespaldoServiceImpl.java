package pe.edu.unamba.leeycomprende.service.impl;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import pe.edu.unamba.leeycomprende.dto.response.RespaldoResponse;
import pe.edu.unamba.leeycomprende.mapper.EvaluacionMapper;
import pe.edu.unamba.leeycomprende.mapper.LecturaMapper;
import pe.edu.unamba.leeycomprende.mapper.UsuarioMapper;
import pe.edu.unamba.leeycomprende.repository.EvaluacionRepository;
import pe.edu.unamba.leeycomprende.repository.LecturaRepository;
import pe.edu.unamba.leeycomprende.repository.UsuarioRepository;
import pe.edu.unamba.leeycomprende.service.RespaldoService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
public class RespaldoServiceImpl implements RespaldoService {
    private final ObjectMapper objectMapper;
    private final UsuarioRepository usuarioRepository;
    private final LecturaRepository lecturaRepository;
    private final EvaluacionRepository evaluacionRepository;
    private final UsuarioMapper usuarioMapper;
    private final LecturaMapper lecturaMapper;
    private final EvaluacionMapper evaluacionMapper;

    public RespaldoServiceImpl(ObjectMapper objectMapper, UsuarioRepository usuarioRepository,
                               LecturaRepository lecturaRepository, EvaluacionRepository evaluacionRepository,
                               UsuarioMapper usuarioMapper, LecturaMapper lecturaMapper,
                               EvaluacionMapper evaluacionMapper) {
        this.objectMapper = objectMapper;
        this.usuarioRepository = usuarioRepository;
        this.lecturaRepository = lecturaRepository;
        this.evaluacionRepository = evaluacionRepository;
        this.usuarioMapper = usuarioMapper;
        this.lecturaMapper = lecturaMapper;
        this.evaluacionMapper = evaluacionMapper;
    }

    @Override
    @Transactional(readOnly = true)
    public byte[] generarJson() {
        RespaldoResponse respaldo = new RespaldoResponse(
                LocalDateTime.now(),
                usuarioRepository.findAll().stream().map(usuarioMapper::toResponse).toList(),
                lecturaRepository.findAll().stream().map(lecturaMapper::toResponse).toList(),
                evaluacionRepository.findAll().stream().map(evaluacionMapper::toResponse).toList());
        try {
            return objectMapper.writerWithDefaultPrettyPrinter().writeValueAsBytes(respaldo);
        } catch (JsonProcessingException exception) {
            throw new IllegalStateException("No se pudo generar el respaldo JSON", exception);
        }
    }
}
