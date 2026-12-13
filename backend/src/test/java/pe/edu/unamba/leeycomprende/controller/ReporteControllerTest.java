package pe.edu.unamba.leeycomprende.controller;

import pe.edu.unamba.leeycomprende.dto.response.ReporteResponse;
import pe.edu.unamba.leeycomprende.service.ReporteService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertSame;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ReporteControllerTest {
    @Mock
    private ReporteService reporteService;
    @InjectMocks
    private ReporteController controller;

    @Test
    void delegaGeneracionDeReporteConFiltros() {
        ReporteResponse response = new ReporteResponse(3, 5, 1, new BigDecimal("14.00"),
                null, Map.of());
        when(reporteService.generar(3, 8L, 13L)).thenReturn(response);

        var admin = pe.edu.unamba.leeycomprende.testsupport.Usuarios.con(pe.edu.unamba.leeycomprende.entity.Rol.ADMINISTRADOR, null);

        assertSame(response, controller.generar(3, 8L, 13L, admin));
        verify(reporteService).generar(3, 8L, 13L);
    }

    @Test
    void elDocenteSoloVeSuGradoAunqueIndiqueOtro() {
        ReporteResponse response = new ReporteResponse(2, 0, 0, BigDecimal.ZERO, null, Map.of());
        when(reporteService.generar(2, null, null)).thenReturn(response);
        var docente = pe.edu.unamba.leeycomprende.testsupport.Usuarios.con(pe.edu.unamba.leeycomprende.entity.Rol.DOCENTE, 2);

        assertSame(response, controller.generar(5, null, null, docente));
        verify(reporteService).generar(2, null, null);
    }

    @Test
    void docenteSinGradoNoPuedeVerReportes() {
        var docente = pe.edu.unamba.leeycomprende.testsupport.Usuarios.con(pe.edu.unamba.leeycomprende.entity.Rol.DOCENTE, null);

        org.junit.jupiter.api.Assertions.assertThrows(org.springframework.security.access.AccessDeniedException.class,
                () -> controller.generar(null, null, null, docente));
    }
}
