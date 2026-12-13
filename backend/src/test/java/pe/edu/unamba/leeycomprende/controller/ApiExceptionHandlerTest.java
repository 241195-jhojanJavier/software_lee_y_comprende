package pe.edu.unamba.leeycomprende.controller;

import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.mock.http.MockHttpInputMessage;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.validation.BeanPropertyBindingResult;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.http.converter.HttpMessageNotReadableException;
import pe.edu.unamba.leeycomprende.exception.RecursoNoEncontradoException;
import pe.edu.unamba.leeycomprende.exception.ReglaNegocioException;

import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.assertEquals;

class ApiExceptionHandlerTest {
    private final ApiExceptionHandler handler = new ApiExceptionHandler();

    @Test
    void respondeErroresDeValidacionConDetalleDeCampos() {
        var bindingResult = new BeanPropertyBindingResult(new Object(), "request");
        bindingResult.addError(new FieldError("request", "username", "obligatorio"));
        var exception = new MethodArgumentNotValidException(null, bindingResult);

        var response = handler.manejarValidacion(exception);

        assertEquals(HttpStatus.BAD_REQUEST.value(), response.estado());
        assertEquals("obligatorio", response.errores().get("username"));
    }

    @Test
    void traduceErroresDeNegocioYRecurso() {
        assertEquals(HttpStatus.BAD_REQUEST.value(),
                handler.manejarReglaNegocio(new ReglaNegocioException("No permitido")).estado());
        assertEquals(HttpStatus.NOT_FOUND.value(),
                handler.manejarNoEncontrado(new RecursoNoEncontradoException("No existe")).estado());
        assertEquals(HttpStatus.UNAUTHORIZED.value(),
                handler.manejarAutenticacion(new BadCredentialsException("credenciales")).estado());
    }

    @Test
    void traduceConflictoYFormatoInvalido() {
        assertEquals(HttpStatus.CONFLICT.value(),
                handler.manejarIntegridad(new DataIntegrityViolationException("conflicto")).estado());
        var input = new MockHttpInputMessage("{}".getBytes(StandardCharsets.UTF_8));
        assertEquals(HttpStatus.BAD_REQUEST.value(),
                handler.manejarFormato(new HttpMessageNotReadableException("json", input)).estado());
    }

    @Test
    void ocultaDetallesDeErroresInternos() {
        var response = handler.manejarErrorInterno(new IllegalStateException("detalle privado"));

        assertEquals(HttpStatus.INTERNAL_SERVER_ERROR.value(), response.estado());
        assertEquals("Ocurrió un error interno", response.mensaje());
    }
}
