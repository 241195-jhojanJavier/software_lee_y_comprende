package pe.edu.unamba.leeycomprende.controller;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.core.userdetails.User;
import pe.edu.unamba.leeycomprende.dto.portal.PortalDto;
import pe.edu.unamba.leeycomprende.service.portal.EvaluacionPortalService;

import java.util.List;

import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class EvaluacionControllerTest {
    @Mock
    private EvaluacionPortalService evaluacionPortalService;
    @InjectMocks
    private EvaluacionController controller;

    @Test
    void delegaEnvioYConsultaConIdentidad() {
        var estudiante = User.withUsername("est").password("hash").authorities("ROLE_ESTUDIANTE").build();
        PortalDto.EnvioRespuestas envio = new PortalDto.EnvioRespuestas(1L, 3L,
                List.of(new PortalDto.RespuestaPregunta(10L, 0, null)));

        controller.enviar(envio, estudiante);
        controller.obtener(7L, estudiante);

        verify(evaluacionPortalService).evaluar(envio, "est");
        verify(evaluacionPortalService).obtener(7L, "est");
    }

    @Test
    void delegaRevisionCritica() {
        PortalDto.RevisionCritica revision = new PortalDto.RevisionCritica(0.5, "Buen argumento");

        var docente = User.withUsername("doc").password("hash").authorities("ROLE_DOCENTE").build();

        controller.criticasPendientes(docente);
        controller.revisarCritica(4L, revision, docente);

        verify(evaluacionPortalService).criticasPendientes("doc");
        verify(evaluacionPortalService).revisarCritica(4L, revision, "doc");
    }
}
