-- Cuentas de prueba: 5 docentes (uno por grado, a cargo de ese grado) y 5 estudiantes por grado.
-- Contrasena de TODAS (en Keycloak, no en esta tabla): 123456
-- Los usuarios deben existir tambien en Keycloak (estan en keycloak/lee-y-comprende-realm.json).
SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;
USE lee_y_comprende_db;

-- Migracion: un docente puede tener un grado a su cargo.
ALTER TABLE usuarios DROP CONSTRAINT chk_usuarios_rol_grado;
ALTER TABLE usuarios ADD CONSTRAINT chk_usuarios_rol_grado CHECK (
    (rol = 'ESTUDIANTE' AND grado IS NOT NULL)
    OR rol = 'DOCENTE'
    OR (rol = 'ADMINISTRADOR' AND grado IS NULL)
);

INSERT INTO usuarios (username, password_hash, nombres, apellidos, rol, grado, puntos, nivel, activo)
VALUES
    ('docente.1', 'KEYCLOAK', 'Docente 1.º grado', 'A cargo', 'DOCENTE', 1, 0, 1, TRUE),
    ('docente.2', 'KEYCLOAK', 'Docente 2.º grado', 'A cargo', 'DOCENTE', 2, 0, 1, TRUE),
    ('docente.3', 'KEYCLOAK', 'Docente 3.º grado', 'A cargo', 'DOCENTE', 3, 0, 1, TRUE),
    ('docente.4', 'KEYCLOAK', 'Docente 4.º grado', 'A cargo', 'DOCENTE', 4, 0, 1, TRUE),
    ('docente.5', 'KEYCLOAK', 'Docente 5.º grado', 'A cargo', 'DOCENTE', 5, 0, 1, TRUE),
    ('g1.est1', 'KEYCLOAK', 'Camila', 'Quispe Mamani', 'ESTUDIANTE', 1, 0, 1, TRUE),
    ('g1.est2', 'KEYCLOAK', 'Diego', 'Huamán Ccori', 'ESTUDIANTE', 1, 0, 1, TRUE),
    ('g1.est3', 'KEYCLOAK', 'Valeria', 'Rojas Condori', 'ESTUDIANTE', 1, 0, 1, TRUE),
    ('g1.est4', 'KEYCLOAK', 'Mateo', 'Flores Yupanqui', 'ESTUDIANTE', 1, 0, 1, TRUE),
    ('g1.est5', 'KEYCLOAK', 'Lucía', 'Ccahuana Soto', 'ESTUDIANTE', 1, 0, 1, TRUE),
    ('g2.est1', 'KEYCLOAK', 'Sebastián', 'Paredes Lazo', 'ESTUDIANTE', 2, 0, 1, TRUE),
    ('g2.est2', 'KEYCLOAK', 'Sofía', 'Mamani Huaylla', 'ESTUDIANTE', 2, 0, 1, TRUE),
    ('g2.est3', 'KEYCLOAK', 'Joaquín', 'Ayala Quispe', 'ESTUDIANTE', 2, 0, 1, TRUE),
    ('g2.est4', 'KEYCLOAK', 'Fernanda', 'Choque Álvarez', 'ESTUDIANTE', 2, 0, 1, TRUE),
    ('g2.est5', 'KEYCLOAK', 'Rodrigo', 'Salas Huamán', 'ESTUDIANTE', 2, 0, 1, TRUE),
    ('g3.est1', 'KEYCLOAK', 'Valentina', 'Torres Cusi', 'ESTUDIANTE', 3, 0, 1, TRUE),
    ('g3.est2', 'KEYCLOAK', 'Thiago', 'Vargas Illanes', 'ESTUDIANTE', 3, 0, 1, TRUE),
    ('g3.est3', 'KEYCLOAK', 'Isabella', 'Cruz Apaza', 'ESTUDIANTE', 3, 0, 1, TRUE),
    ('g3.est4', 'KEYCLOAK', 'Gael', 'Mendoza Pillco', 'ESTUDIANTE', 3, 0, 1, TRUE),
    ('g3.est5', 'KEYCLOAK', 'Renata', 'Ccama Ríos', 'ESTUDIANTE', 3, 0, 1, TRUE),
    ('g4.est1', 'KEYCLOAK', 'Adrián', 'Gutiérrez Sulca', 'ESTUDIANTE', 4, 0, 1, TRUE),
    ('g4.est2', 'KEYCLOAK', 'Mía', 'Palomino Ramos', 'ESTUDIANTE', 4, 0, 1, TRUE),
    ('g4.est3', 'KEYCLOAK', 'Bruno', 'Villca Ortiz', 'ESTUDIANTE', 4, 0, 1, TRUE),
    ('g4.est4', 'KEYCLOAK', 'Luciana', 'Zegarra Luna', 'ESTUDIANTE', 4, 0, 1, TRUE),
    ('g4.est5', 'KEYCLOAK', 'Ian', 'Tapia Cabrera', 'ESTUDIANTE', 4, 0, 1, TRUE),
    ('g5.est1', 'KEYCLOAK', 'Alessandra', 'Huanca Peña', 'ESTUDIANTE', 5, 0, 1, TRUE),
    ('g5.est2', 'KEYCLOAK', 'Máximo', 'Ccopa Guzmán', 'ESTUDIANTE', 5, 0, 1, TRUE),
    ('g5.est3', 'KEYCLOAK', 'Ximena', 'Delgado Aucca', 'ESTUDIANTE', 5, 0, 1, TRUE),
    ('g5.est4', 'KEYCLOAK', 'Santiago', 'Núñez Colque', 'ESTUDIANTE', 5, 0, 1, TRUE),
    ('g5.est5', 'KEYCLOAK', 'Antonella', 'Arce Meza', 'ESTUDIANTE', 5, 0, 1, TRUE)
ON DUPLICATE KEY UPDATE grado = VALUES(grado), rol = VALUES(rol), activo = TRUE;
