package pe.edu.unamba.leeycomprende.dto.response;

import pe.edu.unamba.leeycomprende.entity.Rol;

import java.time.LocalDateTime;

public record UsuarioResponse(
        Long id,
        String username,
        String nombres,
        String apellidos,
        Rol rol,
        Integer grado,
        Integer puntos,
        Integer nivel,
        Boolean activo,
        LocalDateTime fechaCreacion
) {
}
