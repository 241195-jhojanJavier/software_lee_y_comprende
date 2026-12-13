package pe.edu.unamba.leeycomprende.mapper;

import pe.edu.unamba.leeycomprende.dto.response.PreguntaResponse;
import pe.edu.unamba.leeycomprende.entity.Pregunta;
import org.mapstruct.Mapper;

@Mapper(config = MapperConfiguration.class)
public interface PreguntaMapper {
    PreguntaResponse toResponse(Pregunta pregunta);
}
