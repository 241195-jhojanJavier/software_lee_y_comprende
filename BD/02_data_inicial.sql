-- Datos de demostracion para Lee y Comprende.
-- Credenciales de las cuentas de demostracion: 123456
-- Las contrasenas NUNCA se guardan en texto plano: la columna password_hash guarda un hash BCrypt.
-- La cuenta 'admin' (rol ADMINISTRADOR) es el superadministrador: ingresa por el acceso
-- "Docente / Admin" y ve la vista general del sistema (/admin).
-- Los hashes BCrypt son para entornos locales de desarrollo; cambiar estas contrasenas en produccion.

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;
USE lee_y_comprende_db;

INSERT INTO usuarios
    (id, username, password_hash, nombres, apellidos, rol, grado, puntos, nivel, activo)
VALUES
    (1, 'admin', '$2a$10$M4YbM8XSPN1WCT0JM4nLPeDkcziiwN9iGoEwQf9UmMo/Udgrj..Ky',
     'Superadministrador', 'Lee y Comprende', 'ADMINISTRADOR', NULL, 0, 1, TRUE),
    (2, 'docente.demo', '$2a$10$M4YbM8XSPN1WCT0JM4nLPeDkcziiwN9iGoEwQf9UmMo/Udgrj..Ky',
     'Rosa', 'Quispe Huamán', 'DOCENTE', NULL, 0, 1, TRUE),
    (3, 'estudiante.1', '$2a$10$M4YbM8XSPN1WCT0JM4nLPeDkcziiwN9iGoEwQf9UmMo/Udgrj..Ky',
     'Ana', 'Condori Rojas', 'ESTUDIANTE', 1, 0, 1, TRUE),
    (4, 'estudiante.3', '$2a$10$M4YbM8XSPN1WCT0JM4nLPeDkcziiwN9iGoEwQf9UmMo/Udgrj..Ky',
     'Luis', 'Huamán Suyo', 'ESTUDIANTE', 3, 0, 1, TRUE),
    (5, 'estudiante.5', '$2a$10$M4YbM8XSPN1WCT0JM4nLPeDkcziiwN9iGoEwQf9UmMo/Udgrj..Ky',
     'María', 'Ccahuana Paredes', 'ESTUDIANTE', 5, 0, 1, TRUE);

INSERT INTO lecturas
    (id, titulo, grado, area_tematica, dificultad, contenido, docente_id, activo)
VALUES
    (1, 'El cóndor de Apurímac', 3, 'Cultura y naturaleza', 'MEDIA',
     'En las alturas de Apurímac, donde las montañas parecen tocar el cielo, vive el cóndor andino. Sus alas pueden extenderse más de tres metros y le permiten planear durante horas aprovechando las corrientes de aire. No necesita aletear constantemente: observa los valles desde lo alto y desciende cuando encuentra alimento.

En la comunidad de Kishuara, la profesora Elena llevó a sus estudiantes a un mirador para observar estas aves sin acercarse a sus nidos. Les explicó que el cóndor cumple una función importante en el ecosistema porque se alimenta de animales muertos y ayuda a mantener limpio el ambiente.

Los estudiantes notaron que el ave volaba en círculos. Elena les enseñó a mirar el viento y las sombras de las montañas. Antes de regresar, el grupo acordó no dejar basura y compartir con sus familias lo aprendido. Para ellos, proteger al cóndor también significaba cuidar el lugar donde viven.',
     2, TRUE),
    (2, 'La huerta que unió al barrio', 2, 'Ambiente y comunidad', 'BAJA',
     'Al inicio del año escolar, el terreno junto a la biblioteca de Santa Rosa estaba cubierto de hierbas y papeles. La directora propuso convertirlo en una huerta. Las familias llevaron semillas, herramientas y recipientes para recoger agua de lluvia.

Cada aula eligió una tarea. Unos estudiantes removieron la tierra, otros prepararon carteles y un tercer grupo organizó turnos para regar. Don Mateo, un vecino, enseñó que algunas plantas crecen mejor juntas: la cebolla ayuda a proteger a la zanahoria de ciertos insectos.

Después de varias semanas aparecieron las primeras hojas. Cuando llegó la cosecha, los estudiantes compartieron verduras con la cocina escolar y guardaron algunas semillas para la siguiente temporada. El terreno ya no era un espacio olvidado; se había convertido en un lugar de encuentro y aprendizaje para todo el barrio.',
     2, TRUE);

INSERT INTO preguntas
    (id, lectura_id, enunciado, nivel_comprension, tipo_pregunta,
     opcion_a, opcion_b, opcion_c, opcion_d, respuesta_correcta, puntaje)
VALUES
    (1, 1, '¿En qué región se desarrolla la lectura?', 'LITERAL', 'OBJETIVA',
     'Apurímac', 'Piura', 'Loreto', 'Tacna', 'A', 2.50),
    (2, 1, '¿Qué función cumple el cóndor en el ecosistema?', 'LITERAL', 'OBJETIVA',
     'Poliniza los cultivos', 'Ayuda a limpiar el ambiente', 'Construye refugios para peces', 'Dispersa semillas de cactus', 'B', 2.50),
    (3, 1, '¿Por qué el cóndor puede planear durante horas sin aletear constantemente?', 'INFERENCIAL', 'OBJETIVA',
     'Porque duerme mientras vuela', 'Porque aprovecha las corrientes de aire', 'Porque se sujeta de las nubes', 'Porque vuela siempre cuesta abajo', 'B', 2.50),
    (4, 1, '¿Qué se puede inferir sobre la salida organizada por la profesora Elena?', 'INFERENCIAL', 'OBJETIVA',
     'Buscaba acercarse a los nidos', 'Tenia un proposito de observacion y cuidado', 'Era una competencia de vuelo', 'Queria capturar un condor', 'B', 2.50),
    (5, 1, '¿Qué acciones propones para proteger al cóndor y su hábitat? Explica por qué serían útiles.', 'CRITICA', 'ABIERTA',
     NULL, NULL, NULL, NULL, NULL, 5.00),
    (6, 1, '¿Estás de acuerdo con que los estudiantes compartan lo aprendido con sus familias? Fundamenta tu opinión con una idea del texto.', 'CRITICA', 'ABIERTA',
     NULL, NULL, NULL, NULL, NULL, 5.00),
    (7, 2, '¿Qué espacio se transformó en una huerta?', 'LITERAL', 'OBJETIVA',
     'El patio de una tienda', 'El terreno junto a la biblioteca', 'La plaza principal', 'El techo de la escuela', 'B', 2.50),
    (8, 2, '¿Quién enseñó a los estudiantes sobre las plantas que crecen mejor juntas?', 'LITERAL', 'OBJETIVA',
     'La directora', 'La cocinera', 'Don Mateo', 'La profesora Elena', 'C', 2.50),
    (9, 2, '¿Por qué las familias llevaron recipientes para recoger agua de lluvia?', 'INFERENCIAL', 'OBJETIVA',
     'Para decorar la biblioteca', 'Para contar con agua para la huerta', 'Para lavar las herramientas', 'Para guardar las semillas', 'B', 2.50),
    (10, 2, '¿Qué cambio produjo la huerta en la comunidad, además de obtener verduras?', 'INFERENCIAL', 'OBJETIVA',
     'El terreno se cerro al publico', 'La biblioteca dejo de funcionar', 'Se creo un espacio compartido de aprendizaje', 'Las familias dejaron de colaborar', 'C', 2.50),
    (11, 2, '¿Qué otra actividad podría ayudar a mantener la huerta durante todo el año? Explica cómo organizarla.', 'CRITICA', 'ABIERTA',
     NULL, NULL, NULL, NULL, NULL, 5.00),
    (12, 2, '¿Consideras importante que estudiantes y familias trabajen juntos en proyectos comunitarios? Sustenta tu respuesta con el texto.', 'CRITICA', 'ABIERTA',
     NULL, NULL, NULL, NULL, NULL, 5.00);

INSERT INTO insignias
    (id, codigo, nombre, descripcion, puntos_recompensa, activa)
VALUES
    (1, 'PRIMERA_LECTURA', 'Primera lectura', 'Completó su primera lectura y evaluación.', 10, TRUE),
    (2, 'LECTOR_CONSTANTE', 'Lector constante', 'Completó cinco lecturas del sistema.', 25, TRUE),
    (3, 'MENTE_CRITICA', 'Mente crítica', 'Respondió y revisó preguntas de comprensión crítica.', 15, TRUE);
