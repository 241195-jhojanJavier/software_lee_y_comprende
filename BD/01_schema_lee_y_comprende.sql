-- Esquema base de Lee y Comprende para MariaDB 10.6+.
-- Ejecucion: abrir este archivo en DBeaver y ejecutarlo con un usuario con permisos DDL.

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE DATABASE IF NOT EXISTS lee_y_comprende_db
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE lee_y_comprende_db;

CREATE TABLE IF NOT EXISTS usuarios (
    id BIGINT NOT NULL AUTO_INCREMENT,
    username VARCHAR(50) NOT NULL,
    password_hash VARCHAR(60) NOT NULL,
    nombres VARCHAR(100) NOT NULL,
    apellidos VARCHAR(100) NOT NULL,
    rol ENUM('ESTUDIANTE', 'DOCENTE', 'ADMINISTRADOR') NOT NULL,
    grado TINYINT UNSIGNED NULL,
    puntos INT NOT NULL DEFAULT 0,
    nivel INT NOT NULL DEFAULT 1,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT uq_usuarios_username UNIQUE (username),
    CONSTRAINT chk_usuarios_grado CHECK (grado IS NULL OR grado BETWEEN 1 AND 5),
    CONSTRAINT chk_usuarios_puntos CHECK (puntos >= 0),
    CONSTRAINT chk_usuarios_nivel CHECK (nivel >= 1),
    -- Estudiante: grado obligatorio. Docente: grado a su cargo (opcional). Administrador: sin grado.
    CONSTRAINT chk_usuarios_rol_grado CHECK (
        (rol = 'ESTUDIANTE' AND grado IS NOT NULL)
        OR rol = 'DOCENTE'
        OR (rol = 'ADMINISTRADOR' AND grado IS NULL)
    ),
    INDEX idx_usuarios_grado (grado),
    INDEX idx_usuarios_rol_activo (rol, activo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS lecturas (
    id BIGINT NOT NULL AUTO_INCREMENT,
    titulo VARCHAR(200) NOT NULL,
    grado TINYINT UNSIGNED NOT NULL,
    area_tematica VARCHAR(100) NOT NULL,
    dificultad ENUM('BAJA', 'MEDIA', 'ALTA') NOT NULL,
    contenido LONGTEXT NOT NULL,
    docente_id BIGINT NOT NULL,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT chk_lecturas_grado CHECK (grado BETWEEN 1 AND 5),
    CONSTRAINT fk_lecturas_docente FOREIGN KEY (docente_id)
        REFERENCES usuarios (id) ON DELETE RESTRICT ON UPDATE CASCADE,
    INDEX idx_lecturas_grado (grado),
    INDEX idx_lecturas_area_tematica (area_tematica),
    INDEX idx_lecturas_dificultad (dificultad),
    INDEX idx_lecturas_filtros (grado, area_tematica, dificultad),
    INDEX idx_lecturas_docente (docente_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS preguntas (
    id BIGINT NOT NULL AUTO_INCREMENT,
    lectura_id BIGINT NOT NULL,
    enunciado TEXT NOT NULL,
    nivel_comprension ENUM('LITERAL', 'INFERENCIAL', 'CRITICA') NOT NULL,
    tipo_pregunta ENUM('OBJETIVA', 'ABIERTA') NOT NULL,
    opcion_a VARCHAR(255) NULL,
    opcion_b VARCHAR(255) NULL,
    opcion_c VARCHAR(255) NULL,
    opcion_d VARCHAR(255) NULL,
    respuesta_correcta CHAR(1) NULL,
    puntaje DECIMAL(4,2) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT chk_preguntas_puntaje CHECK (puntaje > 0),
    CONSTRAINT chk_preguntas_respuesta CHECK (
        (tipo_pregunta = 'OBJETIVA'
            AND opcion_a IS NOT NULL
            AND opcion_b IS NOT NULL
            AND opcion_c IS NOT NULL
            AND opcion_d IS NOT NULL
            AND respuesta_correcta IS NOT NULL
            AND respuesta_correcta IN ('A', 'B', 'C', 'D'))
        OR
        (tipo_pregunta = 'ABIERTA' AND respuesta_correcta IS NULL)
    ),
    CONSTRAINT fk_preguntas_lectura FOREIGN KEY (lectura_id)
        REFERENCES lecturas (id) ON DELETE CASCADE ON UPDATE CASCADE,
    INDEX idx_preguntas_lectura_nivel (lectura_id, nivel_comprension),
    INDEX idx_preguntas_tipo (tipo_pregunta)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS evaluaciones (
    id BIGINT NOT NULL AUTO_INCREMENT,
    estudiante_id BIGINT NOT NULL,
    lectura_id BIGINT NOT NULL,
    nota_vigesimal DECIMAL(4,2) NOT NULL DEFAULT 0.00,
    puntaje_literal DECIMAL(4,2) NOT NULL DEFAULT 0.00,
    puntaje_inferencial DECIMAL(4,2) NOT NULL DEFAULT 0.00,
    puntaje_critica DECIMAL(4,2) NOT NULL DEFAULT 0.00,
    estado ENUM('COMPLETA', 'PENDIENTE_REVISION') NOT NULL DEFAULT 'COMPLETA',
    retroalimentacion TEXT NULL,
    fecha_evaluacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT chk_evaluaciones_nota CHECK (nota_vigesimal BETWEEN 0 AND 20),
    CONSTRAINT chk_evaluaciones_literal CHECK (puntaje_literal >= 0),
    CONSTRAINT chk_evaluaciones_inferencial CHECK (puntaje_inferencial >= 0),
    CONSTRAINT chk_evaluaciones_critica CHECK (puntaje_critica >= 0),
    CONSTRAINT fk_evaluaciones_estudiante FOREIGN KEY (estudiante_id)
        REFERENCES usuarios (id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_evaluaciones_lectura FOREIGN KEY (lectura_id)
        REFERENCES lecturas (id) ON DELETE RESTRICT ON UPDATE CASCADE,
    INDEX idx_evaluaciones_estudiante_fecha (estudiante_id, fecha_evaluacion),
    INDEX idx_evaluaciones_lectura (lectura_id),
    INDEX idx_evaluaciones_estado (estado),
    INDEX idx_evaluaciones_estudiante_lectura (estudiante_id, lectura_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS respuestas_detalle (
    id BIGINT NOT NULL AUTO_INCREMENT,
    evaluacion_id BIGINT NOT NULL,
    pregunta_id BIGINT NOT NULL,
    respuesta_estudiante TEXT NULL,
    es_correcta BOOLEAN NULL,
    puntaje_obtenido DECIMAL(4,2) NOT NULL DEFAULT 0.00,
    comentario_docente TEXT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uq_respuestas_evaluacion_pregunta UNIQUE (evaluacion_id, pregunta_id),
    CONSTRAINT chk_respuestas_puntaje CHECK (puntaje_obtenido >= 0),
    CONSTRAINT fk_respuestas_evaluacion FOREIGN KEY (evaluacion_id)
        REFERENCES evaluaciones (id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_respuestas_pregunta FOREIGN KEY (pregunta_id)
        REFERENCES preguntas (id) ON DELETE RESTRICT ON UPDATE CASCADE,
    INDEX idx_respuestas_pregunta (pregunta_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS insignias (
    id BIGINT NOT NULL AUTO_INCREMENT,
    codigo VARCHAR(50) NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    descripcion VARCHAR(500) NOT NULL,
    puntos_recompensa INT NOT NULL DEFAULT 0,
    activa BOOLEAN NOT NULL DEFAULT TRUE,
    fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT uq_insignias_codigo UNIQUE (codigo),
    CONSTRAINT chk_insignias_puntos CHECK (puntos_recompensa >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS estudiante_insignias (
    id BIGINT NOT NULL AUTO_INCREMENT,
    estudiante_id BIGINT NOT NULL,
    insignia_id BIGINT NOT NULL,
    fecha_obtencion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT uq_estudiante_insignia UNIQUE (estudiante_id, insignia_id),
    CONSTRAINT fk_estudiante_insignias_estudiante FOREIGN KEY (estudiante_id)
        REFERENCES usuarios (id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_estudiante_insignias_insignia FOREIGN KEY (insignia_id)
        REFERENCES insignias (id) ON DELETE RESTRICT ON UPDATE CASCADE,
    INDEX idx_estudiante_insignias_insignia (insignia_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Lectura en voz alta (reconocimiento de voz). En bases existentes ejecutar 04_lectura_oral.sql.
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
