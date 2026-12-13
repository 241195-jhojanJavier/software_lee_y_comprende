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

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "lecturas", indexes = {
        @Index(name = "idx_lecturas_grado", columnList = "grado"),
        @Index(name = "idx_lecturas_area_tematica", columnList = "area_tematica"),
        @Index(name = "idx_lecturas_dificultad", columnList = "dificultad"),
        @Index(name = "idx_lecturas_filtros", columnList = "grado, area_tematica, dificultad"),
        @Index(name = "idx_lecturas_docente", columnList = "docente_id")})
@Getter
@Setter
@NoArgsConstructor
public class Lectura {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 200)
    private String titulo;

    @Column(nullable = false)
    private Byte grado;

    @Column(name = "area_tematica", nullable = false, length = 100)
    private String areaTematica;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private Dificultad dificultad;

    @Column(nullable = false, columnDefinition = "LONGTEXT")
    private String contenido;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "docente_id", nullable = false)
    private Usuario docente;

    @Column(nullable = false)
    private Boolean activo = true;

    @CreationTimestamp
    @Column(name = "fecha_creacion", nullable = false)
    private LocalDateTime fechaCreacion;

    @OneToMany(mappedBy = "lectura", cascade = CascadeType.PERSIST, orphanRemoval = false)
    private List<Pregunta> preguntas = new ArrayList<>();
}
