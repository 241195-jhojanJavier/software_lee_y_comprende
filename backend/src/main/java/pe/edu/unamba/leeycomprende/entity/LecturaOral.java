package pe.edu.unamba.leeycomprende.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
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
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** Resultado de una lectura en voz alta evaluada con reconocimiento de voz. */
@Entity
@Table(name = "lecturas_orales", indexes = {
        @Index(name = "idx_lecturas_orales_estudiante_fecha", columnList = "estudiante_id, fecha_lectura"),
        @Index(name = "idx_lecturas_orales_lectura", columnList = "lectura_id")})
@Getter
@Setter
@NoArgsConstructor
public class LecturaOral {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "estudiante_id", nullable = false)
    private Usuario estudiante;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "lectura_id", nullable = false)
    private Lectura lectura;

    @Column(name = "palabras_total", nullable = false)
    private Integer palabrasTotal;

    @Column(name = "palabras_correctas", nullable = false)
    private Integer palabrasCorrectas;

    @Column(name = "palabras_aproximadas", nullable = false)
    private Integer palabrasAproximadas;

    @Column(name = "palabras_omitidas", nullable = false)
    private Integer palabrasOmitidas;

    @Column(name = "precision_lectura", nullable = false, precision = 5, scale = 2)
    private BigDecimal precisionLectura;

    @Column(name = "palabras_por_minuto", nullable = false)
    private Integer palabrasPorMinuto;

    @Column(name = "duracion_segundos", nullable = false)
    private Integer duracionSegundos;

    @CreationTimestamp
    @Column(name = "fecha_lectura", nullable = false)
    private LocalDateTime fechaLectura;
}
