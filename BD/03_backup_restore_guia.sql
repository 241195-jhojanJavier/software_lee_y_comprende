-- Guia de verificacion, respaldo y restauracion local para CU-12.
-- Las consultas de esta primera seccion se pueden ejecutar directamente en DBeaver.

USE lee_y_comprende_db;

-- Verificar tablas y motor de almacenamiento.
SHOW TABLE STATUS;

-- Verificar cantidad de usuarios por rol y grado.
SELECT rol, grado, COUNT(*) AS cantidad
FROM usuarios
GROUP BY rol, grado
ORDER BY rol, grado;

-- Verificar lecturas disponibles por grado, area y dificultad.
SELECT grado, area_tematica, dificultad, COUNT(*) AS cantidad
FROM lecturas
WHERE activo = TRUE
GROUP BY grado, area_tematica, dificultad
ORDER BY grado, area_tematica, dificultad;

-- Verificar evaluaciones, estudiante, grado y lectura.
SELECT e.id AS evaluacion_id,
       u.username AS estudiante,
       u.grado,
       l.titulo AS lectura,
       e.nota_vigesimal,
       e.estado,
       e.fecha_evaluacion
FROM evaluaciones AS e
INNER JOIN usuarios AS u ON u.id = e.estudiante_id
INNER JOIN lecturas AS l ON l.id = e.lectura_id
ORDER BY e.fecha_evaluacion DESC;

-- Verificar respuestas pendientes de revision docente.
SELECT e.id AS evaluacion_id,
       u.username AS estudiante,
       l.titulo AS lectura,
       p.enunciado,
       rd.respuesta_estudiante,
       rd.puntaje_obtenido
FROM respuestas_detalle AS rd
INNER JOIN evaluaciones AS e ON e.id = rd.evaluacion_id
INNER JOIN usuarios AS u ON u.id = e.estudiante_id
INNER JOIN lecturas AS l ON l.id = e.lectura_id
INNER JOIN preguntas AS p ON p.id = rd.pregunta_id
WHERE e.estado = 'PENDIENTE_REVISION'
ORDER BY e.fecha_evaluacion, e.id;

-- Respaldo logico local (ejecutar en CMD, no como SQL ni en PowerShell).
-- Se solicita la contrasena de manera interactiva para no guardarla en el comando.
-- Crear previamente la carpeta C:\respaldos.
-- mariadb-dump --host=localhost --port=3306 --user=root --password --single-transaction --routines --triggers --events lee_y_comprende_db > "C:\respaldos\lee_y_comprende_db.sql"

-- Restauracion local (ejecutar en CMD despues de comprobar el archivo).
-- La base de datos debe existir; este comando no elimina ni recrea la base.
-- mariadb --host=localhost --port=3306 --user=root --password lee_y_comprende_db < "C:\respaldos\lee_y_comprende_db.sql"

-- Alternativa en DBeaver: seleccionar la conexion y usar Tools > Restore database
-- (o ejecutar el archivo SQL de respaldo en el editor conectado a lee_y_comprende_db).
-- Tras restaurar, volver a ejecutar las consultas de verificacion anteriores.
