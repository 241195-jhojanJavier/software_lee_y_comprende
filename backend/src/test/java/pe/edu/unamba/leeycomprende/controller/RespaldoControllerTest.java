package pe.edu.unamba.leeycomprende.controller;

import pe.edu.unamba.leeycomprende.service.RespaldoService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RespaldoControllerTest {
    @Mock
    private RespaldoService respaldoService;
    @InjectMocks
    private RespaldoController controller;

    @Test
    void descargaJsonDeRespaldo() {
        byte[] backup = "{\"usuarios\":[]}".getBytes(java.nio.charset.StandardCharsets.UTF_8);
        when(respaldoService.generarJson()).thenReturn(backup);

        var response = controller.descargar();

        assertArrayEquals(backup, response.getBody());
        verify(respaldoService).generarJson();
    }
}
