-- Lecturas adicionales: 2 lecturas por area en cada grado y las 3 dificultades en todos los grados.
-- 1) Corrige el area de las 17 lecturas existentes para que coincida con el filtro de la aplicacion
--    (Comunicacion, Ciencia y Tecnologia, Personal Social, Arte y Cultura).
-- 2) Agrega 23 lecturas nuevas (6 preguntas cada una: 2 literales, 2 inferenciales y 2 criticas abiertas; 20 puntos).
-- Es seguro ejecutarlo mas de una vez: no repite lecturas que ya existen (se comparan por titulo y grado).
SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;
USE lee_y_comprende_db;

-- 1) Areas de las lecturas existentes
UPDATE lecturas SET area_tematica = 'Personal Social' WHERE titulo LIKE 'Mi perro Tuco';
UPDATE lecturas SET area_tematica = 'Ciencia y Tecnología' WHERE titulo LIKE 'La lluvia en la chacra';
UPDATE lecturas SET area_tematica = 'Arte y Cultura' WHERE titulo LIKE 'El pastorcito y su llama';
UPDATE lecturas SET area_tematica = 'Comunicación' WHERE titulo LIKE 'El mercado de mi barrio';
UPDATE lecturas SET area_tematica = 'Personal Social' WHERE titulo LIKE 'La huerta que unió al barrio';
UPDATE lecturas SET area_tematica = 'Ciencia y Tecnología' WHERE titulo LIKE 'Las abejas trabajadoras';
UPDATE lecturas SET area_tematica = 'Arte y Cultura' WHERE titulo LIKE 'El río que perdió su voz';
UPDATE lecturas SET area_tematica = 'Personal Social' WHERE titulo LIKE 'La feria del pueblo';
UPDATE lecturas SET area_tematica = 'Arte y Cultura' WHERE titulo LIKE 'El cóndor de Apurímac';
UPDATE lecturas SET area_tematica = 'Ciencia y Tecnología' WHERE titulo LIKE 'Los beneficios de la quinua';
UPDATE lecturas SET area_tematica = 'Arte y Cultura' WHERE titulo LIKE 'El puente de Q%eswachaka';
UPDATE lecturas SET area_tematica = 'Comunicación' WHERE titulo LIKE 'Un día en la biblioteca';
UPDATE lecturas SET area_tematica = 'Ciencia y Tecnología' WHERE titulo LIKE 'El ciclo del agua';
UPDATE lecturas SET area_tematica = 'Ciencia y Tecnología' WHERE titulo LIKE 'Los guardianes de la laguna';
UPDATE lecturas SET area_tematica = 'Personal Social' WHERE titulo LIKE 'El deporte en equipo';
UPDATE lecturas SET area_tematica = 'Ciencia y Tecnología' WHERE titulo LIKE 'Las redes sociales y los niños';
UPDATE lecturas SET area_tematica = 'Personal Social' WHERE titulo LIKE 'El legado de los quipus';

-- 2) Lecturas nuevas

-- 1.º grado · Comunicación · BAJA
SET @l = NULL;
INSERT INTO lecturas (titulo, grado, area_tematica, dificultad, contenido, docente_id, activo)
SELECT 'Mi cuaderno nuevo', 1, 'Comunicación', 'BAJA', 'Hoy mi mamá me compró un cuaderno nuevo. Es azul y tiene muchas hojas. Voy a escribir mi nombre en la tapa con letras grandes. Mañana lo llevaré al colegio para mostrárselo a mi profesora.', id, TRUE FROM usuarios
WHERE username = 'docente.1'
AND NOT EXISTS (SELECT 1 FROM lecturas WHERE titulo = 'Mi cuaderno nuevo' AND grado = 1);
SET @l = IF(ROW_COUNT() = 1, LAST_INSERT_ID(), NULL);
INSERT INTO preguntas (lectura_id, enunciado, nivel_comprension, tipo_pregunta, opcion_a, opcion_b, opcion_c, opcion_d, respuesta_correcta, puntaje)
SELECT @l, '¿De qué color es el cuaderno?', 'LITERAL', 'OBJETIVA', 'Rojo', 'Azul', 'Verde', 'Amarillo', 'B', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué escribirá en la tapa?', 'LITERAL', 'OBJETIVA', 'Su nombre', 'Su dibujo', 'Su dirección', 'Su edad', 'A', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Cómo se siente el niño con su cuaderno?', 'INFERENCIAL', 'OBJETIVA', 'Asustado', 'Aburrido', 'Cansado', 'Contento', 'D', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Para qué usará el cuaderno en el colegio?', 'INFERENCIAL', 'OBJETIVA', 'Para jugar a la pelota', 'Para dormir', 'Para escribir y aprender', 'Para comer', 'C', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué te gustaría escribir en un cuaderno nuevo?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Cómo cuidas tus útiles escolares?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00 FROM DUAL WHERE @l IS NOT NULL;

-- 1.º grado · Comunicación · MEDIA
SET @l = NULL;
INSERT INTO lecturas (titulo, grado, area_tematica, dificultad, contenido, docente_id, activo)
SELECT 'La carta para mi abuela', 1, 'Comunicación', 'MEDIA', 'Lucía extraña mucho a su abuela, que vive lejos, en Abancay. Una tarde, Lucía tomó una hoja y un lápiz de colores. Escribió: «Abuelita, te quiero mucho. Ven pronto a visitarme». Después dibujó un corazón y una casita. Su mamá puso la carta en un sobre y la llevó al correo.', id, TRUE FROM usuarios
WHERE username = 'docente.1'
AND NOT EXISTS (SELECT 1 FROM lecturas WHERE titulo = 'La carta para mi abuela' AND grado = 1);
SET @l = IF(ROW_COUNT() = 1, LAST_INSERT_ID(), NULL);
INSERT INTO preguntas (lectura_id, enunciado, nivel_comprension, tipo_pregunta, opcion_a, opcion_b, opcion_c, opcion_d, respuesta_correcta, puntaje)
SELECT @l, '¿Dónde vive la abuela de Lucía?', 'LITERAL', 'OBJETIVA', 'En Cusco', 'En Abancay', 'En Lima', 'En la casa de Lucía', 'B', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué dibujó Lucía en la carta?', 'LITERAL', 'OBJETIVA', 'Un corazón y una casita', 'Un sol y una nube', 'Un perro y un gato', 'Una flor', 'A', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Por qué Lucía escribió la carta?', 'INFERENCIAL', 'OBJETIVA', 'Porque tenía tarea', 'Porque quería un regalo', 'Porque estaba enojada', 'Porque extrañaba a su abuela', 'D', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Cómo crees que llegará la carta a la abuela?', 'INFERENCIAL', 'OBJETIVA', 'La llevará un pájaro', 'Se perderá', 'Se enviará por el correo', 'Lucía la lanzará al viento', 'C', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿A quién le escribirías una carta? ¿Qué le dirías?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Por qué es bonito recibir una carta?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00 FROM DUAL WHERE @l IS NOT NULL;

-- 1.º grado · Ciencia y Tecnología · ALTA
SET @l = NULL;
INSERT INTO lecturas (titulo, grado, area_tematica, dificultad, contenido, docente_id, activo)
SELECT 'El viaje de la semilla', 1, 'Ciencia y Tecnología', 'ALTA', 'Una semilla de frijol cayó en la tierra húmeda. Al principio no se veía nada, pero bajo el suelo la semilla se hinchó y sacó una raíz delgada. Días después, un tallito verde salió hacia la luz del sol. Cuando le llegó el agua de la lluvia, abrió sus primeras hojas. Con el tiempo, la pequeña semilla se convirtió en una planta con flores.', id, TRUE FROM usuarios
WHERE username = 'docente.1'
AND NOT EXISTS (SELECT 1 FROM lecturas WHERE titulo = 'El viaje de la semilla' AND grado = 1);
SET @l = IF(ROW_COUNT() = 1, LAST_INSERT_ID(), NULL);
INSERT INTO preguntas (lectura_id, enunciado, nivel_comprension, tipo_pregunta, opcion_a, opcion_b, opcion_c, opcion_d, respuesta_correcta, puntaje)
SELECT @l, '¿Qué sacó primero la semilla bajo el suelo?', 'LITERAL', 'OBJETIVA', 'Una flor', 'Una raíz delgada', 'Una hoja', 'Un fruto', 'B', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Hacia dónde salió el tallito?', 'LITERAL', 'OBJETIVA', 'Hacia la luz del sol', 'Hacia la sombra', 'Hacia abajo', 'Hacia la pared', 'A', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué necesita una semilla para crecer?', 'INFERENCIAL', 'OBJETIVA', 'Solo ruido', 'Solo juguetes', 'Mucho frío', 'Tierra, agua y luz', 'D', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Por qué al principio «no se veía nada»?', 'INFERENCIAL', 'OBJETIVA', 'Porque no había semilla', 'Porque era de noche', 'Porque la semilla estaba creciendo bajo la tierra', 'Porque era muy grande', 'C', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué plantarías tú y cómo la cuidarías?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Por qué es importante cuidar las plantas?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00 FROM DUAL WHERE @l IS NOT NULL;

-- 1.º grado · Personal Social · ALTA
SET @l = NULL;
INSERT INTO lecturas (titulo, grado, area_tematica, dificultad, contenido, docente_id, activo)
SELECT 'Cuidamos nuestro salón', 1, 'Personal Social', 'ALTA', 'En el salón de primer grado, los niños decidieron mantener todo limpio. Camila repartió las tareas: Diego regaba la planta, Valeria recogía los papeles y Mateo ordenaba las sillas. Al terminar la semana, la profesora vio el salón ordenado y felicitó a todos. Camila dijo: «Cuando trabajamos juntos, todo es más fácil y bonito».', id, TRUE FROM usuarios
WHERE username = 'docente.1'
AND NOT EXISTS (SELECT 1 FROM lecturas WHERE titulo = 'Cuidamos nuestro salón' AND grado = 1);
SET @l = IF(ROW_COUNT() = 1, LAST_INSERT_ID(), NULL);
INSERT INTO preguntas (lectura_id, enunciado, nivel_comprension, tipo_pregunta, opcion_a, opcion_b, opcion_c, opcion_d, respuesta_correcta, puntaje)
SELECT @l, '¿Quién regaba la planta?', 'LITERAL', 'OBJETIVA', 'Mateo', 'Diego', 'Valeria', 'Camila', 'B', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué hacía Valeria?', 'LITERAL', 'OBJETIVA', 'Recogía los papeles', 'Ordenaba las sillas', 'Regaba la planta', 'Borraba la pizarra', 'A', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Por qué la profesora felicitó a los niños?', 'INFERENCIAL', 'OBJETIVA', 'Porque llegaron temprano', 'Porque trajeron regalos', 'Porque no hicieron tarea', 'Porque trabajaron en equipo y cuidaron el salón', 'D', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué quiso decir Camila con su frase final?', 'INFERENCIAL', 'OBJETIVA', 'Que es mejor trabajar solo', 'Que la profesora debe limpiar', 'Que compartir las tareas ayuda a lograr las cosas', 'Que no hay que ordenar', 'C', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Cómo ayudas tú en tu salón o en tu casa?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué pasaría si nadie cuidara el salón?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00 FROM DUAL WHERE @l IS NOT NULL;

-- 1.º grado · Arte y Cultura · MEDIA
SET @l = NULL;
INSERT INTO lecturas (titulo, grado, area_tematica, dificultad, contenido, docente_id, activo)
SELECT 'Los colores de mi dibujo', 1, 'Arte y Cultura', 'MEDIA', 'Inti pintó un paisaje con témperas. Usó verde para las montañas, celeste para el cielo y amarillo para el sol. Cuando mezcló azul con amarillo, apareció un color nuevo: el verde. Inti se sorprendió y pintó también un campo de maíz. Al final, colgó su dibujo en la pared del salón.', id, TRUE FROM usuarios
WHERE username = 'docente.1'
AND NOT EXISTS (SELECT 1 FROM lecturas WHERE titulo = 'Los colores de mi dibujo' AND grado = 1);
SET @l = IF(ROW_COUNT() = 1, LAST_INSERT_ID(), NULL);
INSERT INTO preguntas (lectura_id, enunciado, nivel_comprension, tipo_pregunta, opcion_a, opcion_b, opcion_c, opcion_d, respuesta_correcta, puntaje)
SELECT @l, '¿Qué color usó Inti para el cielo?', 'LITERAL', 'OBJETIVA', 'Verde', 'Celeste', 'Amarillo', 'Rojo', 'B', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué pintó Inti además del paisaje?', 'LITERAL', 'OBJETIVA', 'Un campo de maíz', 'Un río', 'Una casa', 'Un puente', 'A', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Por qué se sorprendió Inti?', 'INFERENCIAL', 'OBJETIVA', 'Porque se acabó la témpera', 'Porque se mojó el papel', 'Porque llegó su mamá', 'Porque dos colores mezclados formaron uno nuevo', 'D', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Para qué colgó su dibujo en la pared?', 'INFERENCIAL', 'OBJETIVA', 'Para taparla', 'Para esconderlo', 'Para que todos lo vieran', 'Para guardarlo', 'C', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué dibujarías tú en un paisaje? ¿Qué colores usarías?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Por qué es bueno compartir nuestros dibujos?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00 FROM DUAL WHERE @l IS NOT NULL;

-- 2.º grado · Comunicación · MEDIA
SET @l = NULL;
INSERT INTO lecturas (titulo, grado, area_tematica, dificultad, contenido, docente_id, activo)
SELECT 'El diario de Rosa', 2, 'Comunicación', 'MEDIA', 'Rosa recibió un diario de regalo en su cumpleaños. Cada noche, antes de dormir, escribe lo que hizo durante el día. Ayer contó que ayudó a su papá a cosechar papas y que aprendió a contar hasta cien. También anota sus sueños y las palabras nuevas que escucha. Rosa dice que su diario es como un amigo que guarda sus secretos.', id, TRUE FROM usuarios
WHERE username = 'docente.2'
AND NOT EXISTS (SELECT 1 FROM lecturas WHERE titulo = 'El diario de Rosa' AND grado = 2);
SET @l = IF(ROW_COUNT() = 1, LAST_INSERT_ID(), NULL);
INSERT INTO preguntas (lectura_id, enunciado, nivel_comprension, tipo_pregunta, opcion_a, opcion_b, opcion_c, opcion_d, respuesta_correcta, puntaje)
SELECT @l, '¿Cuándo escribe Rosa en su diario?', 'LITERAL', 'OBJETIVA', 'Por la mañana', 'Cada noche, antes de dormir', 'Al mediodía', 'Solo los domingos', 'B', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué cosecharon ayer Rosa y su papá?', 'LITERAL', 'OBJETIVA', 'Papas', 'Maíz', 'Trigo', 'Quinua', 'A', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Por qué Rosa compara su diario con un amigo?', 'INFERENCIAL', 'OBJETIVA', 'Porque le responde las preguntas', 'Porque juega con ella', 'Porque habla con ella', 'Porque guarda sus secretos y puede contarle todo', 'D', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué aprende Rosa al escribir todos los días?', 'INFERENCIAL', 'OBJETIVA', 'A cocinar', 'A nadar', 'A recordar y ordenar lo que vive', 'A cosechar', 'C', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Escribirías un diario? ¿Qué contarías en él?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué aprendiste hoy que te gustaría anotar?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00 FROM DUAL WHERE @l IS NOT NULL;

-- 2.º grado · Ciencia y Tecnología · ALTA
SET @l = NULL;
INSERT INTO lecturas (titulo, grado, area_tematica, dificultad, contenido, docente_id, activo)
SELECT 'Los animales de la noche', 2, 'Ciencia y Tecnología', 'ALTA', 'Cuando el sol se oculta, algunos animales despiertan. El búho abre sus grandes ojos y vuela sin hacer ruido para cazar ratones. El murciélago duerme colgado de cabeza durante el día y por la noche sale a comer insectos. Estos animales se llaman nocturnos. Tienen sentidos muy desarrollados: el búho ve en la oscuridad y el murciélago se guía con los sonidos que emite. Gracias a ellos, el campo se mantiene sin plagas.', id, TRUE FROM usuarios
WHERE username = 'docente.2'
AND NOT EXISTS (SELECT 1 FROM lecturas WHERE titulo = 'Los animales de la noche' AND grado = 2);
SET @l = IF(ROW_COUNT() = 1, LAST_INSERT_ID(), NULL);
INSERT INTO preguntas (lectura_id, enunciado, nivel_comprension, tipo_pregunta, opcion_a, opcion_b, opcion_c, opcion_d, respuesta_correcta, puntaje)
SELECT @l, '¿Qué come el murciélago por la noche?', 'LITERAL', 'OBJETIVA', 'Frutas dulces', 'Insectos', 'Ratones', 'Semillas', 'B', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Cómo duerme el murciélago durante el día?', 'LITERAL', 'OBJETIVA', 'Colgado de cabeza', 'Echado en el suelo', 'Dentro del agua', 'Sobre una piedra', 'A', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué significa que un animal sea nocturno?', 'INFERENCIAL', 'OBJETIVA', 'Que vive en el agua', 'Que no necesita comer', 'Que solo come ratones', 'Que está activo durante la noche', 'D', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Por qué estos animales ayudan al campo?', 'INFERENCIAL', 'OBJETIVA', 'Porque dan lana', 'Porque producen leche', 'Porque comen plagas y cuidan los cultivos', 'Porque limpian el agua', 'C', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Conoces otros animales que salgan de noche? Cuéntanos de uno.', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Crees que debemos cuidar a los animales nocturnos? ¿Por qué?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00 FROM DUAL WHERE @l IS NOT NULL;

-- 2.º grado · Personal Social · ALTA
SET @l = NULL;
INSERT INTO lecturas (titulo, grado, area_tematica, dificultad, contenido, docente_id, activo)
SELECT 'Las normas de la comunidad', 2, 'Personal Social', 'ALTA', 'En el pueblo de Huancabamba, las familias se reúnen cada mes para decidir cómo cuidar su comunidad. Acuerdan días de limpieza, turnos para regar las chacras y reglas para el uso del agua. Si alguien no cumple, la asamblea conversa con esa persona para ayudarla a mejorar. Don Pedro explica a los niños: «Las normas no son para castigar, sino para que todos vivamos tranquilos y con justicia».', id, TRUE FROM usuarios
WHERE username = 'docente.2'
AND NOT EXISTS (SELECT 1 FROM lecturas WHERE titulo = 'Las normas de la comunidad' AND grado = 2);
SET @l = IF(ROW_COUNT() = 1, LAST_INSERT_ID(), NULL);
INSERT INTO preguntas (lectura_id, enunciado, nivel_comprension, tipo_pregunta, opcion_a, opcion_b, opcion_c, opcion_d, respuesta_correcta, puntaje)
SELECT @l, '¿Cada cuánto tiempo se reúnen las familias?', 'LITERAL', 'OBJETIVA', 'Cada semana', 'Cada mes', 'Cada año', 'Cada día', 'B', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Quién explica a los niños para qué sirven las normas?', 'LITERAL', 'OBJETIVA', 'Don Pedro', 'La profesora', 'El alcalde', 'Una vecina', 'A', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Para qué sirven las normas según don Pedro?', 'INFERENCIAL', 'OBJETIVA', 'Para castigar a los vecinos', 'Para que nadie trabaje', 'Para ganar dinero', 'Para que todos vivan tranquilos y con justicia', 'D', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué hace la asamblea cuando alguien no cumple?', 'INFERENCIAL', 'OBJETIVA', 'La expulsa del pueblo', 'Le quita su chacra', 'Conversa con la persona para ayudarla a mejorar', 'No hace nada', 'C', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué normas hay en tu casa o en tu salón? ¿Para qué sirven?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué harías si un compañero no cumple las normas?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00 FROM DUAL WHERE @l IS NOT NULL;

-- 2.º grado · Arte y Cultura · MEDIA
SET @l = NULL;
INSERT INTO lecturas (titulo, grado, area_tematica, dificultad, contenido, docente_id, activo)
SELECT 'La quena de Anita', 2, 'Arte y Cultura', 'MEDIA', 'Anita aprendió a tocar la quena con su tío Julián. Al principio le salían sonidos chillones y se desanimaba. Su tío le dijo: «Respira hondo y practica un poquito cada día». Anita siguió su consejo. Después de un mes, pudo tocar una canción completa. En la fiesta del pueblo, todos aplaudieron cuando tocó su melodía.', id, TRUE FROM usuarios
WHERE username = 'docente.2'
AND NOT EXISTS (SELECT 1 FROM lecturas WHERE titulo = 'La quena de Anita' AND grado = 2);
SET @l = IF(ROW_COUNT() = 1, LAST_INSERT_ID(), NULL);
INSERT INTO preguntas (lectura_id, enunciado, nivel_comprension, tipo_pregunta, opcion_a, opcion_b, opcion_c, opcion_d, respuesta_correcta, puntaje)
SELECT @l, '¿Con quién aprendió Anita a tocar la quena?', 'LITERAL', 'OBJETIVA', 'Con su papá', 'Con su tío Julián', 'Con su abuelo', 'Con su profesora', 'B', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Cuánto tiempo pasó hasta que tocó una canción completa?', 'LITERAL', 'OBJETIVA', 'Un mes', 'Un día', 'Una semana', 'Un año', 'A', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué consejo ayudó a Anita?', 'INFERENCIAL', 'OBJETIVA', 'Dejar de practicar', 'Tocar muy fuerte', 'Cambiar de instrumento', 'Practicar un poco cada día', 'D', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Por qué aplaudieron en la fiesta?', 'INFERENCIAL', 'OBJETIVA', 'Porque terminó la fiesta', 'Porque llegó su tío', 'Porque Anita tocó muy bien su melodía', 'Porque ya era tarde', 'C', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué instrumento te gustaría aprender? ¿Por qué?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Alguna vez te costó aprender algo? ¿Cómo lo lograste?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00 FROM DUAL WHERE @l IS NOT NULL;

-- 3.º grado · Comunicación · BAJA
SET @l = NULL;
INSERT INTO lecturas (titulo, grado, area_tematica, dificultad, contenido, docente_id, activo)
SELECT 'La adivinanza del abuelo', 3, 'Comunicación', 'BAJA', 'Todas las noches, el abuelo Julio cuenta adivinanzas a sus nietos. Hoy dijo: «Tengo hojas, pero no soy árbol; tengo lomo, pero no soy animal. Me abres y me lees. ¿Qué soy?». Los niños pensaron un momento. Ana gritó: «¡Un libro!». El abuelo sonrió y dijo que había acertado.', id, TRUE FROM usuarios
WHERE username = 'docente.3'
AND NOT EXISTS (SELECT 1 FROM lecturas WHERE titulo = 'La adivinanza del abuelo' AND grado = 3);
SET @l = IF(ROW_COUNT() = 1, LAST_INSERT_ID(), NULL);
INSERT INTO preguntas (lectura_id, enunciado, nivel_comprension, tipo_pregunta, opcion_a, opcion_b, opcion_c, opcion_d, respuesta_correcta, puntaje)
SELECT @l, '¿Quién cuenta adivinanzas a los niños?', 'LITERAL', 'OBJETIVA', 'El profesor', 'El abuelo Julio', 'El papá', 'Un vecino', 'B', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Cuál era la respuesta de la adivinanza?', 'LITERAL', 'OBJETIVA', 'Un libro', 'Un árbol', 'Un animal', 'Un cuaderno', 'A', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Por qué la respuesta es «un libro»?', 'INFERENCIAL', 'OBJETIVA', 'Porque es verde', 'Porque vuela', 'Porque hace ruido', 'Porque tiene hojas, tiene lomo y se abre para leerlo', 'D', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Cómo se sintió el abuelo cuando Ana acertó?', 'INFERENCIAL', 'OBJETIVA', 'Molesto', 'Dormido', 'Contento', 'Asustado', 'C', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, 'Inventa una adivinanza corta para tus compañeros.', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Por qué crees que las adivinanzas ayudan a pensar?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00 FROM DUAL WHERE @l IS NOT NULL;

-- 3.º grado · Comunicación · MEDIA
SET @l = NULL;
INSERT INTO lecturas (titulo, grado, area_tematica, dificultad, contenido, docente_id, activo)
SELECT 'Una noticia en la escuela', 3, 'Comunicación', 'MEDIA', 'Esta semana, los estudiantes de tercer grado publicaron un periódico mural. En él escribieron noticias sobre la feria de ciencias, el campeonato de fútbol y la campaña de limpieza. Cada noticia responde preguntas básicas: qué pasó, quién participó, dónde y cuándo ocurrió. La profesora explicó que una noticia debe ser clara y verdadera para informar bien. Muchos padres se detuvieron a leer el periódico al recoger a sus hijos.', id, TRUE FROM usuarios
WHERE username = 'docente.3'
AND NOT EXISTS (SELECT 1 FROM lecturas WHERE titulo = 'Una noticia en la escuela' AND grado = 3);
SET @l = IF(ROW_COUNT() = 1, LAST_INSERT_ID(), NULL);
INSERT INTO preguntas (lectura_id, enunciado, nivel_comprension, tipo_pregunta, opcion_a, opcion_b, opcion_c, opcion_d, respuesta_correcta, puntaje)
SELECT @l, '¿Qué publicaron los estudiantes de tercer grado?', 'LITERAL', 'OBJETIVA', 'Un libro de cuentos', 'Un periódico mural', 'Una revista de moda', 'Un afiche de cine', 'B', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Sobre qué eventos escribieron?', 'LITERAL', 'OBJETIVA', 'La feria de ciencias, el fútbol y la limpieza', 'Cumpleaños, viaje y paseo', 'Teatro, música y baile', 'Lluvia, calor y viento', 'A', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Por qué una noticia debe ser verdadera?', 'INFERENCIAL', 'OBJETIVA', 'Para que sea larga', 'Para que tenga dibujos', 'Para que sea divertida', 'Para informar correctamente a los lectores', 'D', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Por qué se detuvieron los padres a leer el periódico?', 'INFERENCIAL', 'OBJETIVA', 'Porque estaban obligados', 'Porque no tenían nada que hacer', 'Porque les interesó informarse de lo que pasa en la escuela', 'Porque era de noche', 'C', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué noticia de tu escuela escribirías?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Por qué es importante que las noticias sean verdaderas?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00 FROM DUAL WHERE @l IS NOT NULL;

-- 3.º grado · Ciencia y Tecnología · ALTA
SET @l = NULL;
INSERT INTO lecturas (titulo, grado, area_tematica, dificultad, contenido, docente_id, activo)
SELECT 'La energía del sol', 3, 'Ciencia y Tecnología', 'ALTA', 'El sol nos da luz y calor todos los días. También puede producir electricidad con ayuda de los paneles solares. En muchas comunidades alejadas de Apurímac, donde no llega la luz eléctrica, las familias usan paneles solares para encender focos y cargar sus radios. Esta energía es limpia porque no produce humo ni contamina el aire. Además, nunca se acaba, a diferencia de la leña o el petróleo. Por eso, muchos científicos creen que será muy importante en el futuro.', id, TRUE FROM usuarios
WHERE username = 'docente.3'
AND NOT EXISTS (SELECT 1 FROM lecturas WHERE titulo = 'La energía del sol' AND grado = 3);
SET @l = IF(ROW_COUNT() = 1, LAST_INSERT_ID(), NULL);
INSERT INTO preguntas (lectura_id, enunciado, nivel_comprension, tipo_pregunta, opcion_a, opcion_b, opcion_c, opcion_d, respuesta_correcta, puntaje)
SELECT @l, '¿Qué usan las familias para tener electricidad?', 'LITERAL', 'OBJETIVA', 'Velas', 'Paneles solares', 'Leña', 'Baterías de auto', 'B', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué hacen las familias con esa energía?', 'LITERAL', 'OBJETIVA', 'Encienden focos y cargan radios', 'Cocinan y lavan', 'Riegan y aran', 'Hacen queso', 'A', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Por qué se dice que la energía solar es limpia?', 'INFERENCIAL', 'OBJETIVA', 'Porque sirve para lavar', 'Porque es blanca', 'Porque es fría', 'Porque no produce humo ni contamina el aire', 'D', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué ventaja tiene sobre el petróleo?', 'INFERENCIAL', 'OBJETIVA', 'Es más pesada', 'Huele mejor', 'Nunca se acaba', 'Es más cara', 'C', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Cómo ayudaría la energía solar a tu comunidad?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué podemos hacer en casa para ahorrar energía?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00 FROM DUAL WHERE @l IS NOT NULL;

-- 3.º grado · Personal Social · ALTA
SET @l = NULL;
INSERT INTO lecturas (titulo, grado, area_tematica, dificultad, contenido, docente_id, activo)
SELECT 'Los derechos del niño', 3, 'Personal Social', 'ALTA', 'Todos los niños del mundo tienen derechos. Tienen derecho a la educación, a la salud, a un nombre y a jugar. Estos derechos se escribieron en un documento llamado Convención sobre los Derechos del Niño. Pero tener derechos también implica tener responsabilidades: estudiar con esfuerzo, respetar a los demás y cuidar el ambiente. En la escuela de Marcos, cada año se celebra una semana para recordar estos derechos con dibujos, canciones y obras de teatro.', id, TRUE FROM usuarios
WHERE username = 'docente.3'
AND NOT EXISTS (SELECT 1 FROM lecturas WHERE titulo = 'Los derechos del niño' AND grado = 3);
SET @l = IF(ROW_COUNT() = 1, LAST_INSERT_ID(), NULL);
INSERT INTO preguntas (lectura_id, enunciado, nivel_comprension, tipo_pregunta, opcion_a, opcion_b, opcion_c, opcion_d, respuesta_correcta, puntaje)
SELECT @l, '¿Cómo se llama el documento donde se escribieron los derechos?', 'LITERAL', 'OBJETIVA', 'Libro de las Normas', 'Convención sobre los Derechos del Niño', 'Código de la escuela', 'Himno Nacional', 'B', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué hacen cada año en la escuela de Marcos?', 'LITERAL', 'OBJETIVA', 'Celebran una semana para recordar los derechos', 'Hacen un examen', 'Organizan una venta', 'Salen de paseo', 'A', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué quiere decir que los derechos traen responsabilidades?', 'INFERENCIAL', 'OBJETIVA', 'Que los derechos no importan', 'Que solo los adultos tienen deberes', 'Que los niños no deben jugar', 'Que los niños también deben cumplir deberes, como estudiar y respetar', 'D', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Por qué se celebra una semana de los derechos?', 'INFERENCIAL', 'OBJETIVA', 'Para tener vacaciones', 'Para no estudiar', 'Para que los niños los conozcan y los valoren', 'Para vender dibujos', 'C', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué derecho te parece más importante? ¿Por qué?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué responsabilidades tienes en tu casa y en tu escuela?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00 FROM DUAL WHERE @l IS NOT NULL;

-- 4.º grado · Comunicación · MEDIA
SET @l = NULL;
INSERT INTO lecturas (titulo, grado, area_tematica, dificultad, contenido, docente_id, activo)
SELECT 'El poder de las palabras', 4, 'Comunicación', 'MEDIA', 'Las palabras pueden alegrar o lastimar. Cuando decimos «gracias», «por favor» o «disculpa», hacemos que los demás se sientan respetados. En cambio, los insultos y las burlas dejan heridas que no se ven. En el salón de cuarto grado, la profesora propuso un reto: durante una semana, cada estudiante debía usar solo palabras amables. Al final, los niños notaron que había menos peleas y más compañerismo. Alberto confesó: «Descubrí que hablar bien también es una forma de ayudar».', id, TRUE FROM usuarios
WHERE username = 'docente.4'
AND NOT EXISTS (SELECT 1 FROM lecturas WHERE titulo = 'El poder de las palabras' AND grado = 4);
SET @l = IF(ROW_COUNT() = 1, LAST_INSERT_ID(), NULL);
INSERT INTO preguntas (lectura_id, enunciado, nivel_comprension, tipo_pregunta, opcion_a, opcion_b, opcion_c, opcion_d, respuesta_correcta, puntaje)
SELECT @l, '¿Cuál fue el reto de la profesora?', 'LITERAL', 'OBJETIVA', 'Leer un libro', 'Usar solo palabras amables durante una semana', 'Escribir un cuento', 'Guardar silencio', 'B', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué notaron los niños al final de la semana?', 'LITERAL', 'OBJETIVA', 'Menos peleas y más compañerismo', 'Más tarea', 'Menos recreo', 'Más ruido', 'A', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Por qué se dice que los insultos dejan «heridas que no se ven»?', 'INFERENCIAL', 'OBJETIVA', 'Porque dejan cicatrices en la piel', 'Porque nadie los escucha', 'Porque se olvidan rápido', 'Porque dañan los sentimientos de las personas', 'D', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué quiso decir Alberto con su frase final?', 'INFERENCIAL', 'OBJETIVA', 'Que no hay que hablar', 'Que las palabras no importan', 'Que hablar con respeto ayuda a los demás', 'Que hay que gritar más', 'C', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué palabra amable usarías hoy con un compañero?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Cómo podemos solucionar un conflicto sin insultar?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00 FROM DUAL WHERE @l IS NOT NULL;

-- 4.º grado · Personal Social · BAJA
SET @l = NULL;
INSERT INTO lecturas (titulo, grado, area_tematica, dificultad, contenido, docente_id, activo)
SELECT 'Mi familia y sus tareas', 4, 'Personal Social', 'BAJA', 'En la casa de Rosa todos colaboran. Su mamá prepara el desayuno, su papá lava la ropa y su hermano mayor lleva a los animales a pastar. Rosa tiende su cama y ayuda a poner la mesa. Los domingos, toda la familia limpia la casa y luego juegan juntos. Rosa piensa que repartir las tareas hace que nadie se canse demasiado.', id, TRUE FROM usuarios
WHERE username = 'docente.4'
AND NOT EXISTS (SELECT 1 FROM lecturas WHERE titulo = 'Mi familia y sus tareas' AND grado = 4);
SET @l = IF(ROW_COUNT() = 1, LAST_INSERT_ID(), NULL);
INSERT INTO preguntas (lectura_id, enunciado, nivel_comprension, tipo_pregunta, opcion_a, opcion_b, opcion_c, opcion_d, respuesta_correcta, puntaje)
SELECT @l, '¿Quién lleva a los animales a pastar?', 'LITERAL', 'OBJETIVA', 'La mamá', 'El hermano mayor', 'El papá', 'Rosa', 'B', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué hace Rosa en casa?', 'LITERAL', 'OBJETIVA', 'Tiende su cama y ayuda a poner la mesa', 'Prepara el desayuno', 'Lava la ropa', 'Cuida a los animales', 'A', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Por qué Rosa piensa que repartir las tareas es bueno?', 'INFERENCIAL', 'OBJETIVA', 'Porque no hay que trabajar', 'Porque se gana dinero', 'Porque se juega menos', 'Porque así nadie se cansa demasiado', 'D', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué hace la familia después de limpiar los domingos?', 'INFERENCIAL', 'OBJETIVA', 'Duerme todo el día', 'Sale de viaje', 'Juega junta', 'Estudia', 'C', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué tareas haces tú en tu casa?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Por qué es importante que toda la familia colabore?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00 FROM DUAL WHERE @l IS NOT NULL;

-- 4.º grado · Personal Social · ALTA
SET @l = NULL;
INSERT INTO lecturas (titulo, grado, area_tematica, dificultad, contenido, docente_id, activo)
SELECT 'Un alcalde escolar justo', 4, 'Personal Social', 'ALTA', 'Cada año, la escuela de Lucho elige a su alcalde escolar mediante votación. Los candidatos presentan sus propuestas: uno propone más áreas verdes, otra pide ampliar la biblioteca y otro quiere organizar campeonatos. Los estudiantes escuchan, comparan y votan en secreto, sin presiones. La candidata ganadora, Camila, agradeció a todos y recordó que gobernar significa escuchar y cumplir lo prometido. Dijo además que trabajaría con sus rivales, porque las buenas ideas valen sin importar quién las proponga.', id, TRUE FROM usuarios
WHERE username = 'docente.4'
AND NOT EXISTS (SELECT 1 FROM lecturas WHERE titulo = 'Un alcalde escolar justo' AND grado = 4);
SET @l = IF(ROW_COUNT() = 1, LAST_INSERT_ID(), NULL);
INSERT INTO preguntas (lectura_id, enunciado, nivel_comprension, tipo_pregunta, opcion_a, opcion_b, opcion_c, opcion_d, respuesta_correcta, puntaje)
SELECT @l, '¿Cómo se elige al alcalde escolar?', 'LITERAL', 'OBJETIVA', 'Por sorteo', 'Por votación', 'Por edad', 'Lo elige la profesora', 'B', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Quién ganó la elección?', 'LITERAL', 'OBJETIVA', 'Camila', 'Lucho', 'El candidato de los campeonatos', 'Nadie', 'A', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Por qué el voto es secreto?', 'INFERENCIAL', 'OBJETIVA', 'Para esconder los resultados', 'Para ganar tiempo', 'Para que no se sepa quién ganó', 'Para que nadie sea presionado y cada uno decida libremente', 'D', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué demuestra Camila al decir que trabajará con sus rivales?', 'INFERENCIAL', 'OBJETIVA', 'Que ya no confía en nadie', 'Que quiere castigarlos', 'Que valora las buenas ideas de todos', 'Que no cumplirá lo prometido', 'C', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué propuesta presentarías si fueras alcalde escolar?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Por qué es importante participar en las elecciones?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00 FROM DUAL WHERE @l IS NOT NULL;

-- 4.º grado · Arte y Cultura · MEDIA
SET @l = NULL;
INSERT INTO lecturas (titulo, grado, area_tematica, dificultad, contenido, docente_id, activo)
SELECT 'Los tejidos de mi comunidad', 4, 'Arte y Cultura', 'MEDIA', 'En muchas comunidades andinas, las mujeres tejen con lana de oveja y de alpaca. Primero hilan la lana con una rueca; luego la tiñen con tintes naturales hechos de plantas y flores. Los diseños de los tejidos cuentan historias: las líneas ondulantes representan los ríos y los rombos, las montañas. Cada tejido puede tardar meses en terminarse. Por eso, cuando alguien compra uno, está valorando el trabajo y la cultura de su pueblo.', id, TRUE FROM usuarios
WHERE username = 'docente.4'
AND NOT EXISTS (SELECT 1 FROM lecturas WHERE titulo = 'Los tejidos de mi comunidad' AND grado = 4);
SET @l = IF(ROW_COUNT() = 1, LAST_INSERT_ID(), NULL);
INSERT INTO preguntas (lectura_id, enunciado, nivel_comprension, tipo_pregunta, opcion_a, opcion_b, opcion_c, opcion_d, respuesta_correcta, puntaje)
SELECT @l, '¿Con qué lana tejen en las comunidades andinas?', 'LITERAL', 'OBJETIVA', 'Solo de algodón', 'De oveja y de alpaca', 'De nailon', 'De plástico', 'B', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué representan los rombos en los tejidos?', 'LITERAL', 'OBJETIVA', 'Las montañas', 'Los ríos', 'Las estrellas', 'Los caminos', 'A', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Por qué se dice que los diseños «cuentan historias»?', 'INFERENCIAL', 'OBJETIVA', 'Porque tienen letras', 'Porque son muy grandes', 'Porque son de muchos colores', 'Porque representan elementos y tradiciones de la comunidad', 'D', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Por qué es valioso comprar un tejido?', 'INFERENCIAL', 'OBJETIVA', 'Porque es barato', 'Porque dura poco', 'Porque se reconoce el trabajo y la cultura de quienes lo hicieron', 'Porque pesa poco', 'C', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué diseño tejerías tú y qué querrías contar con él?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Cómo podemos valorar las artesanías de nuestro país?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00 FROM DUAL WHERE @l IS NOT NULL;

-- 4.º grado · Arte y Cultura · ALTA
SET @l = NULL;
INSERT INTO lecturas (titulo, grado, area_tematica, dificultad, contenido, docente_id, activo)
SELECT 'El retablo ayacuchano', 4, 'Arte y Cultura', 'ALTA', 'El retablo ayacuchano es una pequeña caja de madera con puertas, dentro de la cual hay figuras hechas con una pasta de papa cocida y yeso. Las figuras representan escenas de la vida andina: fiestas, siembras, danzas y celebraciones religiosas. Los artistas, llamados retablistas, pintan cada figura con mucha paciencia y detalle. Antiguamente, estas cajas eran pequeños altares que los arrieros llevaban en sus viajes; hoy se conservan como obras de arte y forman parte del patrimonio cultural del Perú. Muchos jóvenes aprenden este oficio para continuar la tradición.', id, TRUE FROM usuarios
WHERE username = 'docente.4'
AND NOT EXISTS (SELECT 1 FROM lecturas WHERE titulo = 'El retablo ayacuchano' AND grado = 4);
SET @l = IF(ROW_COUNT() = 1, LAST_INSERT_ID(), NULL);
INSERT INTO preguntas (lectura_id, enunciado, nivel_comprension, tipo_pregunta, opcion_a, opcion_b, opcion_c, opcion_d, respuesta_correcta, puntaje)
SELECT @l, '¿Con qué materiales se hacen las figuras del retablo?', 'LITERAL', 'OBJETIVA', 'Con madera y plástico', 'Con pasta de papa cocida y yeso', 'Con barro y paja', 'Con lana y algodón', 'B', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Cómo se llaman los artistas que pintan retablos?', 'LITERAL', 'OBJETIVA', 'Retablistas', 'Alfareros', 'Tejedores', 'Escultores', 'A', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Por qué muchos jóvenes aprenden este oficio?', 'INFERENCIAL', 'OBJETIVA', 'Para no estudiar', 'Para viajar como arrieros', 'Porque es muy fácil', 'Para continuar la tradición', 'D', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué significa que el retablo sea patrimonio cultural?', 'INFERENCIAL', 'OBJETIVA', 'Que es un objeto sin valor', 'Que solo pertenece a una familia', 'Que es un tesoro de la cultura del país que debe cuidarse', 'Que está hecho de plástico', 'C', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué escena de tu comunidad pondrías en un retablo?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Por qué es importante conservar las tradiciones artísticas?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00 FROM DUAL WHERE @l IS NOT NULL;

-- 5.º grado · Comunicación · BAJA
SET @l = NULL;
INSERT INTO lecturas (titulo, grado, area_tematica, dificultad, contenido, docente_id, activo)
SELECT 'Cómo hacer un afiche', 5, 'Comunicación', 'BAJA', 'Un afiche es un papel grande que usamos para dar un mensaje a muchas personas. Debe tener un título llamativo, un dibujo que llame la atención y pocas palabras. Los colores ayudan a que se vea desde lejos. Por ejemplo, para cuidar el agua podemos dibujar una gota y escribir: «Cierra el caño, cuida el agua».', id, TRUE FROM usuarios
WHERE username = 'docente.5'
AND NOT EXISTS (SELECT 1 FROM lecturas WHERE titulo = 'Cómo hacer un afiche' AND grado = 5);
SET @l = IF(ROW_COUNT() = 1, LAST_INSERT_ID(), NULL);
INSERT INTO preguntas (lectura_id, enunciado, nivel_comprension, tipo_pregunta, opcion_a, opcion_b, opcion_c, opcion_d, respuesta_correcta, puntaje)
SELECT @l, '¿Qué es un afiche?', 'LITERAL', 'OBJETIVA', 'Un cuento largo', 'Un papel grande para dar un mensaje', 'Una carta personal', 'Un libro de texto', 'B', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué mensaje se da como ejemplo?', 'LITERAL', 'OBJETIVA', 'Cierra el caño, cuida el agua', 'Lee más libros', 'Guarda silencio', 'No corras en el patio', 'A', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Por qué un afiche lleva pocas palabras?', 'INFERENCIAL', 'OBJETIVA', 'Para que no se entienda', 'Para ahorrar papel', 'Porque no sabemos escribir', 'Para que el mensaje se lea rápido y se recuerde', 'D', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Para qué se usan colores llamativos?', 'INFERENCIAL', 'OBJETIVA', 'Para gastar pintura', 'Para ocultar el texto', 'Para que se vea desde lejos y atraiga la atención', 'Solo para adornar', 'C', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué mensaje pondrías en un afiche para tu colegio?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué dibujo elegirías y por qué?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00 FROM DUAL WHERE @l IS NOT NULL;

-- 5.º grado · Comunicación · MEDIA
SET @l = NULL;
INSERT INTO lecturas (titulo, grado, area_tematica, dificultad, contenido, docente_id, activo)
SELECT 'La entrevista a un artesano', 5, 'Comunicación', 'MEDIA', 'Para su tarea, Luis entrevistó a don Alfonso, un alfarero de su comunidad. Preparó preguntas con anticipación: ¿Desde cuándo trabaja el barro? ¿Quién le enseñó? ¿Qué es lo más difícil de su oficio? Don Alfonso respondió que aprendió de su padre a los diez años y que lo más difícil es esperar que las piezas se sequen bien antes de hornearlas. Luis anotó las respuestas y luego redactó un texto para compartir con su clase. Aprendió que una buena entrevista necesita escuchar con atención.', id, TRUE FROM usuarios
WHERE username = 'docente.5'
AND NOT EXISTS (SELECT 1 FROM lecturas WHERE titulo = 'La entrevista a un artesano' AND grado = 5);
SET @l = IF(ROW_COUNT() = 1, LAST_INSERT_ID(), NULL);
INSERT INTO preguntas (lectura_id, enunciado, nivel_comprension, tipo_pregunta, opcion_a, opcion_b, opcion_c, opcion_d, respuesta_correcta, puntaje)
SELECT @l, '¿A quién entrevistó Luis?', 'LITERAL', 'OBJETIVA', 'A un tejedor', 'A don Alfonso, un alfarero', 'A su abuelo', 'A un profesor', 'B', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué es lo más difícil del oficio, según don Alfonso?', 'LITERAL', 'OBJETIVA', 'Esperar que las piezas se sequen bien antes de hornearlas', 'Pintar las piezas', 'Vender las piezas', 'Cargar el barro', 'A', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Por qué Luis preparó las preguntas con anticipación?', 'INFERENCIAL', 'OBJETIVA', 'Para terminar muy rápido', 'Para que don Alfonso no hablara', 'Para copiar de un libro', 'Para no olvidar lo que quería saber y conducir la conversación', 'D', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué aprendió Luis sobre las entrevistas?', 'INFERENCIAL', 'OBJETIVA', 'Que hay que hablar mucho', 'Que no se anota nada', 'Que es importante escuchar con atención', 'Que solo sirven para la tarea', 'C', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿A qué persona de tu comunidad te gustaría entrevistar? ¿Qué le preguntarías?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Por qué es valioso conocer el trabajo de otras personas?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00 FROM DUAL WHERE @l IS NOT NULL;

-- 5.º grado · Ciencia y Tecnología · ALTA
SET @l = NULL;
INSERT INTO lecturas (titulo, grado, area_tematica, dificultad, contenido, docente_id, activo)
SELECT 'Los glaciares y el cambio climático', 5, 'Ciencia y Tecnología', 'ALTA', 'Los glaciares son grandes masas de hielo que se forman en las altas montañas. En los Andes del Perú, muchos nevados han perdido gran parte de su hielo en las últimas décadas debido al aumento de la temperatura del planeta. Esto preocupa porque el agua del deshielo alimenta ríos y lagunas que abastecen a las comunidades y a las ciudades. Si los glaciares desaparecen, habrá menos agua para beber, regar los cultivos y generar energía. Los científicos recomiendan reducir la contaminación, cuidar los bosques y ahorrar energía para frenar el calentamiento.', id, TRUE FROM usuarios
WHERE username = 'docente.5'
AND NOT EXISTS (SELECT 1 FROM lecturas WHERE titulo = 'Los glaciares y el cambio climático' AND grado = 5);
SET @l = IF(ROW_COUNT() = 1, LAST_INSERT_ID(), NULL);
INSERT INTO preguntas (lectura_id, enunciado, nivel_comprension, tipo_pregunta, opcion_a, opcion_b, opcion_c, opcion_d, respuesta_correcta, puntaje)
SELECT @l, '¿Dónde se forman los glaciares?', 'LITERAL', 'OBJETIVA', 'En las playas', 'En las altas montañas', 'En el desierto', 'En la selva baja', 'B', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué alimenta el agua del deshielo?', 'LITERAL', 'OBJETIVA', 'Ríos y lagunas', 'Volcanes', 'Carreteras', 'Los mares', 'A', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Por qué los nevados han perdido hielo?', 'INFERENCIAL', 'OBJETIVA', 'Porque nadie los visita', 'Porque llueve demasiado', 'Porque son muy altos', 'Por el aumento de la temperatura del planeta', 'D', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué consecuencia tendría la desaparición de los glaciares?', 'INFERENCIAL', 'OBJETIVA', 'Habría más agua para todos', 'Habría más hielo en la costa', 'Habría menos agua para beber, regar y generar energía', 'No cambiaría nada', 'C', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué acciones puedes hacer tú para frenar el calentamiento global?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué harías si tu comunidad se quedara sin agua?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00 FROM DUAL WHERE @l IS NOT NULL;

-- 5.º grado · Arte y Cultura · MEDIA
SET @l = NULL;
INSERT INTO lecturas (titulo, grado, area_tematica, dificultad, contenido, docente_id, activo)
SELECT 'El carnaval de mi pueblo', 5, 'Arte y Cultura', 'MEDIA', 'El carnaval apurimeño es una de las fiestas más alegres de la región. Cada año, entre febrero y marzo, las comunidades se visten con trajes de colores, bailan al ritmo de música andina y cantan coplas llenas de humor. Los participantes arman comparsas y recorren las calles del pueblo. En medio de la fiesta se reparten comidas típicas. Más que una diversión, el carnaval une a las familias y refuerza la identidad de los pueblos andinos.', id, TRUE FROM usuarios
WHERE username = 'docente.5'
AND NOT EXISTS (SELECT 1 FROM lecturas WHERE titulo = 'El carnaval de mi pueblo' AND grado = 5);
SET @l = IF(ROW_COUNT() = 1, LAST_INSERT_ID(), NULL);
INSERT INTO preguntas (lectura_id, enunciado, nivel_comprension, tipo_pregunta, opcion_a, opcion_b, opcion_c, opcion_d, respuesta_correcta, puntaje)
SELECT @l, '¿En qué época se celebra el carnaval apurimeño?', 'LITERAL', 'OBJETIVA', 'En diciembre', 'Entre febrero y marzo', 'En julio', 'En octubre', 'B', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué arman los participantes para recorrer las calles?', 'LITERAL', 'OBJETIVA', 'Comparsas', 'Barcos', 'Muros', 'Puentes', 'A', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Por qué el carnaval refuerza la identidad de los pueblos?', 'INFERENCIAL', 'OBJETIVA', 'Porque se celebra en la ciudad', 'Porque es una fiesta nueva', 'Porque lo organiza la escuela', 'Porque mantiene vivas las costumbres que comparten', 'D', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué significa que el carnaval une a las familias?', 'INFERENCIAL', 'OBJETIVA', 'Que las separa', 'Que las enfrenta', 'Que las reúne para celebrar juntas', 'Que las pone a trabajar', 'C', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué fiesta tradicional de tu comunidad te gusta más? ¿Por qué?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Cómo podemos conservar las fiestas tradicionales?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00 FROM DUAL WHERE @l IS NOT NULL;

-- 5.º grado · Arte y Cultura · ALTA
SET @l = NULL;
INSERT INTO lecturas (titulo, grado, area_tematica, dificultad, contenido, docente_id, activo)
SELECT 'El teatro, un arte de equipo', 5, 'Arte y Cultura', 'ALTA', 'El teatro es un arte en el que los actores representan historias frente a un público. Para lograrlo, combinan la voz, los gestos y el movimiento del cuerpo. Detrás de cada obra hay muchas personas: el dramaturgo que escribe el guion, el director que organiza los ensayos, los técnicos que cuidan la luz y el sonido y los diseñadores del vestuario. Aunque a veces solo vemos a los actores, todo el equipo es indispensable. En el Perú, el teatro también ha servido para denunciar problemas sociales y para mantener vivas leyendas y tradiciones de nuestros pueblos.', id, TRUE FROM usuarios
WHERE username = 'docente.5'
AND NOT EXISTS (SELECT 1 FROM lecturas WHERE titulo = 'El teatro, un arte de equipo' AND grado = 5);
SET @l = IF(ROW_COUNT() = 1, LAST_INSERT_ID(), NULL);
INSERT INTO preguntas (lectura_id, enunciado, nivel_comprension, tipo_pregunta, opcion_a, opcion_b, opcion_c, opcion_d, respuesta_correcta, puntaje)
SELECT @l, '¿Qué combinan los actores para representar una historia?', 'LITERAL', 'OBJETIVA', 'La pintura y la música', 'La voz, los gestos y el movimiento del cuerpo', 'Solo las palabras', 'Las fotografías', 'B', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Quién escribe el guion de una obra?', 'LITERAL', 'OBJETIVA', 'El dramaturgo', 'El director', 'El técnico', 'El actor', 'A', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Por qué se dice que «todo el equipo es indispensable»?', 'INFERENCIAL', 'OBJETIVA', 'Porque solo importan los actores', 'Porque hay muchas personas', 'Porque todos actúan', 'Porque cada persona cumple una tarea necesaria para que la obra funcione', 'D', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Para qué ha servido el teatro en el Perú, además de entretener?', 'INFERENCIAL', 'OBJETIVA', 'Para vender entradas', 'Para evitar el estudio', 'Para denunciar problemas sociales y mantener vivas las tradiciones', 'Para castigar a las personas', 'C', 2.50 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Qué historia te gustaría representar en una obra? ¿Qué papel tomarías?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00 FROM DUAL WHERE @l IS NOT NULL
UNION ALL SELECT @l, '¿Por qué crees que el arte puede ayudar a mejorar la sociedad?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00 FROM DUAL WHERE @l IS NOT NULL;
