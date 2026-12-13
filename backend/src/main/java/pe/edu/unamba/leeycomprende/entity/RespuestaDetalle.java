package pe.edu.unamba.leeycomprende.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Entity
@Table(name = "respuestas_detalle",
        uniqueConstraints = @UniqueConstraint(name = "uq_respuestas_evaluacion_pregunta",
                columnNames = {"evaluacion_id", "pregunta_id"}))
@Getter
@Setter
@NoArgsConstructor
public class RespuestaDetalle {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "evaluacion_id", nullable = false)
    private Evaluacion evaluacion;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "pregunta_id", nullable = false)
    private Pregunta pregunta;

    @Column(name = "respuesta_estudiante", columnDefinition = "TEXT")
    private String respuestaEstudiante;

    @Column(name = "es_correcta")
    private Boolean esCorrecta;

    @Column(name = "puntaje_obtenido", nullable = false, precision = 4, scale = 2)
    private BigDecimal puntajeObtenido = BigDecimal.ZERO;

    @Column(name = "comentario_docente", columnDefinition = "TEXT")
    private String comentarioDocente;
}
