package pe.edu.unamba.leeycomprende.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import pe.edu.unamba.leeycomprende.dto.response.ApiErrorResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.util.matcher.AntPathRequestMatcher;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.io.IOException;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Configuration
@EnableMethodSecurity
@org.springframework.boot.context.properties.EnableConfigurationProperties(KeycloakProperties.class)
public class SecurityConfiguration {
    private final String allowedOrigin;

    public SecurityConfiguration(@Value("${app.cors.allowed-origin}") String allowedOrigin) {
        this.allowedOrigin = allowedOrigin;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http, ObjectMapper objectMapper,
                                                   KeycloakJwtConverter jwtConverter) throws Exception {
        return http
                // CSRF sigue activo. Solo se exime lo que no depende de cookies del navegador:
                // las peticiones con token Bearer (que un sitio externo no puede añadir) y los
                // endpoints públicos que se usan antes de tener sesión.
                .csrf(csrf -> csrf.ignoringRequestMatchers(
                        SecurityConfiguration::llevaTokenBearer,
                        new AntPathRequestMatcher("/api/auth/**"),
                        new AntPathRequestMatcher("/api/estudiantes", HttpMethod.POST.name())))
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .exceptionHandling(exceptions -> exceptions
                        .authenticationEntryPoint((request, response, exception) ->
                                escribirError(objectMapper, response, HttpStatus.UNAUTHORIZED, "Autenticación requerida"))
                        .accessDeniedHandler((request, response, exception) ->
                                escribirError(objectMapper, response, HttpStatus.FORBIDDEN,
                                        "No tiene permisos para esta operación")))
                .authorizeHttpRequests(authorize -> authorize
                        .requestMatchers("/api/auth/**", "/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html").permitAll()
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        // La pantalla de ingreso lista y registra estudiantes antes de tener sesión.
                        .requestMatchers(HttpMethod.GET, "/api/estudiantes").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/estudiantes").permitAll()
                        .anyRequest().authenticated())
                // Los tokens los emite Keycloak; aquí solo se validan (firma, emisor y expiración).
                .oauth2ResourceServer(oauth -> oauth
                        .authenticationEntryPoint((request, response, exception) ->
                                escribirError(objectMapper, response, HttpStatus.UNAUTHORIZED, "Autenticación requerida"))
                        .jwt(jwt -> jwt.jwtAuthenticationConverter(jwtConverter::convert)))
                .build();
    }

    private static boolean llevaTokenBearer(HttpServletRequest request) {
        String cabecera = request.getHeader(HttpHeaders.AUTHORIZATION);
        return cabecera != null && cabecera.regionMatches(true, 0, "Bearer ", 0, 7);
    }

    private void escribirError(ObjectMapper objectMapper, HttpServletResponse response,
                               HttpStatus status, String message) throws IOException {
        response.setStatus(status.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        objectMapper.writeValue(response.getOutputStream(),
                new ApiErrorResponse(LocalDateTime.now(), status.value(), message, Map.of()));
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(List.of(allowedOrigin));
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("Authorization", "Content-Type", "Accept"));
        configuration.setExposedHeaders(List.of("Authorization"));
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }
}
