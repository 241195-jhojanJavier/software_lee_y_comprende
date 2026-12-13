package pe.edu.unamba.leeycomprende.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Entity
@Table(name = "preguntas", indexes = {
        @Index(name = "idx_preguntas_lectura_nivel", columnList = "lectura_id, nivel_comprension"),
        @Index(name = "idx_preguntas_tipo", columnList = "tipo_pregunta")})
@Getter
@Setter
@NoArgsConstructor
public class Pregunta {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "lectura_id", nullable = false)
    private Lectura lectura;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String enunciado;

    @Enumerated(EnumType.STRING)
    @Column(name = "nivel_comprension", nullable = false, length = 15)
    private NivelComprension nivelComprension;

    @Enumerated(EnumType.STRING)
    @Column(name = "tipo_pregunta", nullable = false, length = 10)
    private TipoPregunta tipoPregunta;

    @Column(name = "opcion_a", length = 255)
    private String opcionA;

    @Column(name = "opcion_b", length = 255)
    private String opcionB;

    @Column(name = "opcion_c", length = 255)
    private String opcionC;

    @Column(name = "opcion_d", length = 255)
    private String opcionD;

    @Column(name = "respuesta_correcta", length = 1, columnDefinition = "CHAR(1)")
    private String respuestaCorrecta;

    @Column(nullable = false, precision = 4, scale = 2)
    private BigDecimal puntaje;
}
