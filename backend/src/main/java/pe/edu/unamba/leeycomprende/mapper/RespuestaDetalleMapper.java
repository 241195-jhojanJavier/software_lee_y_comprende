package pe.edu.unamba.leeycomprende.mapper;

import pe.edu.unamba.leeycomprende.dto.response.RespuestaDetalleResponse;
import pe.edu.unamba.leeycomprende.entity.RespuestaDetalle;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(config = MapperConfiguration.class)
public interface RespuestaDetalleMapper {
    @Mapping(target = "preguntaId", source = "pregunta.id")
    RespuestaDetalleResponse toResponse(RespuestaDetalle respuesta);
}
