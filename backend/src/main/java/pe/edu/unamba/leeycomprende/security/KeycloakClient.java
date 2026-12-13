package pe.edu.unamba.leeycomprende.security;

import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import pe.edu.unamba.leeycomprende.exception.ReglaNegocioException;

import java.util.List;
import java.util.Map;

/**
 * Cliente mínimo de Keycloak: emite tokens (password grant, para mantener el formulario propio del
 * portal) y crea usuarios con la Admin API usando la cuenta de servicio del cliente del backend.
 */
@Component
public class KeycloakClient {
    private final KeycloakProperties props;
    private final RestClient http;

    public KeycloakClient(KeycloakProperties props, RestClient.Builder builder) {
        this.props = props;
        this.http = builder.build();
    }

    /** Devuelve el access_token de Keycloak o lanza ReglaNegocioException si las credenciales no son válidas. */
    public String iniciarSesion(String username, String password, String mensajeInvalido) {
        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("grant_type", "password");
        form.add("username", username);
        form.add("password", password);
        form.add("scope", "openid");
        agregarCliente(form);
        try {
            Map<?, ?> r = http.post().uri(props.realmUrl() + "/protocol/openid-connect/token")
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED).body(form)
                    .retrieve().body(Map.class);
            return String.valueOf(r.get("access_token"));
        } catch (HttpClientErrorException e) {
            throw new ReglaNegocioException(mensajeInvalido);
        } catch (RestClientException e) {
            throw new ReglaNegocioException("No se pudo contactar al servicio de autenticación (Keycloak).");
        }
    }

    /** Crea el usuario con su contraseña y rol de realm. */
    public void crearUsuario(String username, String nombres, String apellidos, String password,
                             String rol, Integer grado) {
        try {
            String token = tokenDeServicio();
            Map<String, Object> cuerpo = new java.util.HashMap<>();
            cuerpo.put("username", username);
            cuerpo.put("firstName", nombres);
            cuerpo.put("lastName", apellidos.isBlank() ? "-" : apellidos);
            // Keycloak exige un correo para completar la cuenta; los estudiantes no tienen uno.
            cuerpo.put("email", username + "@lyc.local");
            cuerpo.put("emailVerified", true);
            cuerpo.put("enabled", true);
            cuerpo.put("credentials", List.of(Map.of("type", "password", "value", password, "temporary", false)));
            if (grado != null) {
                cuerpo.put("attributes", Map.of("grado", List.of(String.valueOf(grado))));
            }
            var respuesta = http.post().uri(props.adminUrl() + "/users")
                    .headers(h -> h.setBearerAuth(token)).contentType(MediaType.APPLICATION_JSON)
                    .body(cuerpo).retrieve().toBodilessEntity();
            String ubicacion = respuesta.getHeaders().getLocation().getPath();
            String id = ubicacion.substring(ubicacion.lastIndexOf('/') + 1);
            Object rolRep = http.get().uri(props.adminUrl() + "/roles/" + rol)
                    .headers(h -> h.setBearerAuth(token)).retrieve().body(Map.class);
            http.post().uri(props.adminUrl() + "/users/" + id + "/role-mappings/realm")
                    .headers(h -> h.setBearerAuth(token)).contentType(MediaType.APPLICATION_JSON)
                    .body(List.of(rolRep)).retrieve().toBodilessEntity();
        } catch (HttpClientErrorException e) {
            throw new ReglaNegocioException("No se pudo crear la cuenta en el servicio de autenticación.");
        } catch (RestClientException e) {
            throw new ReglaNegocioException("No se pudo contactar al servicio de autenticación (Keycloak).");
        }
    }

    /** Restablece la contraseña (no temporal) del usuario en Keycloak. */
    public void cambiarContrasena(String username, String password) {
        try {
            String token = tokenDeServicio();
            List<?> encontrados = http.get()
                    .uri(props.adminUrl() + "/users?username={u}&exact=true", username)
                    .headers(h -> h.setBearerAuth(token)).retrieve().body(List.class);
            if (encontrados == null || encontrados.isEmpty()) {
                throw new ReglaNegocioException("El usuario no existe en el servicio de autenticación.");
            }
            String id = String.valueOf(((Map<?, ?>) encontrados.get(0)).get("id"));
            http.put().uri(props.adminUrl() + "/users/" + id + "/reset-password")
                    .headers(h -> h.setBearerAuth(token)).contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("type", "password", "value", password, "temporary", false))
                    .retrieve().toBodilessEntity();
        } catch (HttpClientErrorException e) {
            throw new ReglaNegocioException("No se pudo cambiar la contraseña en el servicio de autenticación.");
        } catch (RestClientException e) {
            throw new ReglaNegocioException("No se pudo contactar al servicio de autenticación (Keycloak).");
        }
    }

    private String tokenDeServicio() {
        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("grant_type", "client_credentials");
        agregarCliente(form);
        Map<?, ?> r = http.post().uri(props.realmUrl() + "/protocol/openid-connect/token")
                .contentType(MediaType.APPLICATION_FORM_URLENCODED).body(form).retrieve().body(Map.class);
        return String.valueOf(r.get("access_token"));
    }

    private void agregarCliente(MultiValueMap<String, String> form) {
        form.add("client_id", props.clientId());
        form.add("client_secret", props.clientSecret());
    }
}
