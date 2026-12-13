package pe.edu.unamba.leeycomprende.mapper;

import pe.edu.unamba.leeycomprende.dto.response.EvaluacionResponse;
import pe.edu.unamba.leeycomprende.entity.Evaluacion;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(config = MapperConfiguration.class, uses = RespuestaDetalleMapper.class)
public interface EvaluacionMapper {
    @Mapping(target = "estudianteId", source = "estudiante.id")
    @Mapping(target = "lecturaId", source = "lectura.id")
    EvaluacionResponse toResponse(Evaluacion evaluacion);
}
