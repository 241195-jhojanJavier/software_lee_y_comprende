package pe.edu.unamba.leeycomprende.security;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;
import pe.edu.unamba.leeycomprende.exception.ReglaNegocioException;

import java.net.URI;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withCreatedEntity;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withServerError;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class KeycloakClientTest {
    private static final String TOKEN = "http://kc/realms/lyc/protocol/openid-connect/token";
    private static final String ADMIN = "http://kc/admin/realms/lyc";

    private MockRestServiceServer servidor;
    private KeycloakClient cliente;

    @BeforeEach
    void preparar() {
        RestClient.Builder builder = RestClient.builder();
        servidor = MockRestServiceServer.bindTo(builder).build();
        cliente = new KeycloakClient(new KeycloakProperties("http://kc", "lyc", "id", "secreto"), builder);
    }

    private void responder(String url, HttpMethod metodo, String json) {
        servidor.expect(requestTo(url)).andExpect(method(metodo))
                .andRespond(withSuccess(json, MediaType.APPLICATION_JSON));
    }

    private void responderTokenDeServicio() {
        responder(TOKEN, HttpMethod.POST, "{\"access_token\":\"servicio\"}");
    }

    @Test
    void iniciaSesionYDevuelveElToken() {
        responder(TOKEN, HttpMethod.POST, "{\"access_token\":\"abc\"}");

        assertEquals("abc", cliente.iniciarSesion("ana", "clave", "mal"));
        servidor.verify();
    }

    @Test
    void informaCredencialesInvalidas() {
        servidor.expect(requestTo(TOKEN)).andRespond(withStatus(HttpStatus.UNAUTHORIZED));

        ReglaNegocioException e = assertThrows(ReglaNegocioException.class,
                () -> cliente.iniciarSesion("ana", "x", "mal"));
        assertEquals("mal", e.getMessage());
    }

    @Test
    void informaSiKeycloakNoResponde() {
        servidor.expect(requestTo(TOKEN)).andRespond(withServerError());

        assertThrows(ReglaNegocioException.class, () -> cliente.iniciarSesion("ana", "x", "mal"));
    }

    @Test
    void creaElUsuarioYLeAsignaSuRol() {
        responderTokenDeServicio();
        servidor.expect(requestTo(ADMIN + "/users")).andExpect(method(HttpMethod.POST))
                .andRespond(withCreatedEntity(URI.create(ADMIN + "/users/u1")));
        responder(ADMIN + "/roles/ESTUDIANTE", HttpMethod.GET, "{\"name\":\"ESTUDIANTE\"}");
        servidor.expect(requestTo(ADMIN + "/users/u1/role-mappings/realm")).andRespond(withSuccess());

        cliente.crearUsuario("ana", "Ana", "", "clave1", "ESTUDIANTE", 2);

        servidor.verify();
    }

    @Test
    void informaErroresAlCrear() {
        responderTokenDeServicio();
        servidor.expect(requestTo(ADMIN + "/users")).andRespond(withStatus(HttpStatus.CONFLICT));
        assertThrows(ReglaNegocioException.class,
                () -> cliente.crearUsuario("ana", "Ana", "Paz", "clave1", "DOCENTE", null));

        servidor.reset();
        servidor.expect(requestTo(TOKEN)).andRespond(withServerError());
        assertThrows(ReglaNegocioException.class,
                () -> cliente.crearUsuario("ana", "Ana", "Paz", "clave1", "DOCENTE", null));
    }

    @Test
    void cambiaLaContrasena() {
        responderTokenDeServicio();
        responder(ADMIN + "/users?username=ana&exact=true", HttpMethod.GET, "[{\"id\":\"u1\"}]");
        servidor.expect(requestTo(ADMIN + "/users/u1/reset-password")).andExpect(method(HttpMethod.PUT))
                .andRespond(withSuccess());

        cliente.cambiarContrasena("ana", "nueva1");

        servidor.verify();
    }

    @Test
    void informaErroresAlCambiarLaContrasena() {
        responderTokenDeServicio();
        responder(ADMIN + "/users?username=ana&exact=true", HttpMethod.GET, "[]");
        assertThrows(ReglaNegocioException.class, () -> cliente.cambiarContrasena("ana", "nueva1"));

        servidor.reset();
        servidor.expect(requestTo(TOKEN)).andRespond(withStatus(HttpStatus.FORBIDDEN));
        assertThrows(ReglaNegocioException.class, () -> cliente.cambiarContrasena("ana", "nueva1"));

        servidor.reset();
        servidor.expect(requestTo(TOKEN)).andRespond(withServerError());
        assertThrows(ReglaNegocioException.class, () -> cliente.cambiarContrasena("ana", "nueva1"));
    }
}
