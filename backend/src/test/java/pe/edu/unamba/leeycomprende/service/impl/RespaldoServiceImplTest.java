package pe.edu.unamba.leeycomprende.service.impl;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import pe.edu.unamba.leeycomprende.entity.Rol;
import pe.edu.unamba.leeycomprende.entity.Usuario;
import pe.edu.unamba.leeycomprende.mapper.EvaluacionMapperImpl;
import pe.edu.unamba.leeycomprende.mapper.LecturaMapperImpl;
import pe.edu.unamba.leeycomprende.mapper.PreguntaMapperImpl;
import pe.edu.unamba.leeycomprende.mapper.RespuestaDetalleMapperImpl;
import pe.edu.unamba.leeycomprende.mapper.UsuarioMapperImpl;
import pe.edu.unamba.leeycomprende.repository.EvaluacionRepository;
import pe.edu.unamba.leeycomprende.repository.LecturaRepository;
import pe.edu.unamba.leeycomprende.repository.UsuarioRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.nio.charset.StandardCharsets;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RespaldoServiceImplTest {
    @Mock
    private UsuarioRepository usuarioRepository;
    @Mock
    private LecturaRepository lecturaRepository;
    @Mock
    private EvaluacionRepository evaluacionRepository;

    @Test
    void exportaDatosEnJsonSinIncluirContrasenas() {
        Usuario usuario = new Usuario();
        usuario.setId(1L);
        usuario.setUsername("admin");
        usuario.setPasswordHash("hash-confidencial");
        usuario.setNombres("Admin");
        usuario.setApellidos("Demo");
        usuario.setRol(Rol.ADMINISTRADOR);
        usuario.setActivo(true);
        when(usuarioRepository.findAll()).thenReturn(List.of(usuario));
        when(lecturaRepository.findAll()).thenReturn(List.of());
        when(evaluacionRepository.findAll()).thenReturn(List.of());
        var preguntaMapper = new PreguntaMapperImpl();
        RespaldoServiceImpl service = new RespaldoServiceImpl(
                new ObjectMapper().registerModule(new JavaTimeModule()),
                usuarioRepository, lecturaRepository, evaluacionRepository,
                new UsuarioMapperImpl(), new LecturaMapperImpl(preguntaMapper),
                new EvaluacionMapperImpl(new RespuestaDetalleMapperImpl()));

        String json = new String(service.generarJson(), StandardCharsets.UTF_8);

        assertTrue(json.contains("\"username\" : \"admin\""));
        assertFalse(json.contains("hash-confidencial"));
        assertTrue(json.contains("\"usuarios\""));
    }
}
