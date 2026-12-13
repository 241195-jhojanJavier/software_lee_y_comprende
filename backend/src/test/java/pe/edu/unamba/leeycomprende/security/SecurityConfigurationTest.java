package pe.edu.unamba.leeycomprende.security;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;

class SecurityConfigurationTest {
    @Test
    void configuraCorsYEncriptacionBcrypt() {
        SecurityConfiguration configuration = new SecurityConfiguration("http://localhost:4200");

        var cors = configuration.corsConfigurationSource().getCorsConfiguration(
                new org.springframework.mock.web.MockHttpServletRequest());
        String hash = configuration.passwordEncoder().encode("password");

        assertEquals("http://localhost:4200", cors.getAllowedOrigins().get(0));
        assertTrue(cors.getAllowedMethods().contains("OPTIONS"));
        assertTrue(configuration.passwordEncoder().matches("password", hash));
    }
}
