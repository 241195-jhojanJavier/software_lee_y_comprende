package pe.edu.unamba.leeycomprende.security;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** Datos de conexión con Keycloak (instalación local, sin Docker). */
@ConfigurationProperties(prefix = "app.keycloak")
public record KeycloakProperties(String serverUrl, String realm, String clientId, String clientSecret) {
    public String realmUrl() {
        return serverUrl + "/realms/" + realm;
    }

    public String adminUrl() {
        return serverUrl + "/admin/realms/" + realm;
    }
}
