package pe.edu.unamba.leeycomprende.mapper;

import pe.edu.unamba.leeycomprende.dto.response.UsuarioResponse;
import pe.edu.unamba.leeycomprende.entity.Usuario;
import org.mapstruct.Mapper;

@Mapper(config = MapperConfiguration.class)
public interface UsuarioMapper {
    UsuarioResponse toResponse(Usuario usuario);
}
