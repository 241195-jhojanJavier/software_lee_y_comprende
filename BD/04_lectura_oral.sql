-- Migración: lectura en voz alta (reconocimiento de voz).
-- Ejecutar UNA VEZ sobre una base existente (DBeaver), después de 01_schema_lee_y_comprende.sql.
-- Es idempotente: puede ejecutarse de nuevo sin efectos.

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

USE lee_y_comprende_db;

CREATE TABLE IF NOT EXISTS lecturas_orales (
    id BIGINT NOT NULL AUTO_INCREMENT,
    estudiante_id BIGINT NOT NULL,
    lectura_id BIGINT NOT NULL,
    palabras_total INT NOT NULL,
    palabras_correctas INT NOT NULL,
    palabras_aproximadas INT NOT NULL,
    palabras_omitidas INT NOT NULL,
    precision_lectura DECIMAL(5,2) NOT NULL,
    palabras_por_minuto INT NOT NULL DEFAULT 0,
    duracion_segundos INT NOT NULL,
    fecha_lectura DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT chk_lecturas_orales_total CHECK (palabras_total > 0),
    CONSTRAINT chk_lecturas_orales_conteo CHECK (
        palabras_correctas >= 0 AND palabras_aproximadas >= 0 AND palabras_omitidas >= 0
        AND palabras_correctas + palabras_aproximadas + palabras_omitidas = palabras_total),
    CONSTRAINT chk_lecturas_orales_precision CHECK (precision_lectura BETWEEN 0 AND 100),
    CONSTRAINT chk_lecturas_orales_duracion CHECK (duracion_segundos > 0),
    CONSTRAINT fk_lecturas_orales_estudiante FOREIGN KEY (estudiante_id)
        REFERENCES usuarios (id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_lecturas_orales_lectura FOREIGN KEY (lectura_id)
        REFERENCES lecturas (id) ON DELETE RESTRICT ON UPDATE CASCADE,
    INDEX idx_lecturas_orales_estudiante_fecha (estudiante_id, fecha_lectura),
    INDEX idx_lecturas_orales_lectura (lectura_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
