package pe.edu.unamba.leeycomprende.mapper;

import pe.edu.unamba.leeycomprende.dto.response.LecturaResponse;
import pe.edu.unamba.leeycomprende.entity.Lectura;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(config = MapperConfiguration.class, uses = PreguntaMapper.class)
public interface LecturaMapper {
    @Mapping(target = "docenteId", source = "docente.id")
    LecturaResponse toResponse(Lectura lectura);
}
