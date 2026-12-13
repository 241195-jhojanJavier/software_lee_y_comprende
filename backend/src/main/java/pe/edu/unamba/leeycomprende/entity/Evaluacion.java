package pe.edu.unamba.leeycomprende.entity;

import jakarta.persistence.CascadeType;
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
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "evaluaciones", indexes = {
        @Index(name = "idx_evaluaciones_estudiante_fecha", columnList = "estudiante_id, fecha_evaluacion"),
        @Index(name = "idx_evaluaciones_lectura", columnList = "lectura_id"),
        @Index(name = "idx_evaluaciones_estado", columnList = "estado"),
        @Index(name = "idx_evaluaciones_estudiante_lectura", columnList = "estudiante_id, lectura_id")})
@Getter
@Setter
@NoArgsConstructor
public class Evaluacion {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "estudiante_id", nullable = false)
    private Usuario estudiante;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "lectura_id", nullable = false)
    private Lectura lectura;

    @Column(name = "nota_vigesimal", nullable = false, precision = 4, scale = 2)
    private BigDecimal notaVigesimal = BigDecimal.ZERO;

    @Column(name = "puntaje_literal", nullable = false, precision = 4, scale = 2)
    private BigDecimal puntajeLiteral = BigDecimal.ZERO;

    @Column(name = "puntaje_inferencial", nullable = false, precision = 4, scale = 2)
    private BigDecimal puntajeInferencial = BigDecimal.ZERO;

    @Column(name = "puntaje_critica", nullable = false, precision = 4, scale = 2)
    private BigDecimal puntajeCritica = BigDecimal.ZERO;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private EstadoEvaluacion estado = EstadoEvaluacion.COMPLETA;

    @Column(columnDefinition = "TEXT")
    private String retroalimentacion;

    @CreationTimestamp
    @Column(name = "fecha_evaluacion", nullable = false)
    private LocalDateTime fechaEvaluacion;

    @OneToMany(mappedBy = "evaluacion", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<RespuestaDetalle> respuestas = new ArrayList<>();
}
