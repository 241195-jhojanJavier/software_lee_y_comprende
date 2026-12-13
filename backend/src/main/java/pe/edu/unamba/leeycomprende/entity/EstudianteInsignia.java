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
import jakarta.persistence.UniqueConstraint;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "estudiante_insignias",
        uniqueConstraints = @UniqueConstraint(name = "uq_estudiante_insignia", columnNames = {"estudiante_id", "insignia_id"}),
        indexes = @Index(name = "idx_estudiante_insignias_insignia", columnList = "insignia_id"))
@Getter
@Setter
@NoArgsConstructor
public class EstudianteInsignia {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "estudiante_id", nullable = false)
    private Usuario estudiante;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "insignia_id", nullable = false)
    private Insignia insignia;

    @CreationTimestamp
    @Column(name = "fecha_obtencion", nullable = false)
    private LocalDateTime fechaObtencion;
}
