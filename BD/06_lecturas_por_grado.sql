-- Lecturas de prueba: 3 por grado (dificultad BAJA, MEDIA y ALTA), cada una con 6 preguntas
-- (2 literales, 2 inferenciales y 2 criticas abiertas que el docente califica). Total por lectura: 20 puntos.
-- Cada lectura queda a cargo del docente de su grado (docente.1 ... docente.5, ver 05_*.sql).
-- Ejecutar UNA sola vez (no verifica duplicados).
SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;
USE lee_y_comprende_db;


-- 1.º grado · BAJA
INSERT INTO lecturas (titulo, grado, area_tematica, dificultad, contenido, docente_id, activo)
SELECT 'Mi perro Tuco', 1, 'Mascotas y familia', 'BAJA', 'Tuco es mi perro. Tuco es pequeño y tiene el pelo negro. Le gusta correr en el patio con su pelota roja. Cuando llego del colegio, Tuco mueve la cola y salta de alegría. Por las noches duerme junto a mi cama.', id, TRUE FROM usuarios WHERE username = 'docente.1';
SET @l = LAST_INSERT_ID();
INSERT INTO preguntas (lectura_id, enunciado, nivel_comprension, tipo_pregunta, opcion_a, opcion_b, opcion_c, opcion_d, respuesta_correcta, puntaje) VALUES
    (@l, '¿De qué color es el pelo de Tuco?', 'LITERAL', 'OBJETIVA', 'Blanco', 'Negro', 'Marrón', 'Gris', 'B', 2.50),
    (@l, '¿Con qué le gusta jugar a Tuco?', 'LITERAL', 'OBJETIVA', 'Con una soga', 'Con un hueso', 'Con su pelota roja', 'Con un gato', 'C', 2.50),
    (@l, '¿Cómo se siente Tuco cuando llega el niño del colegio?', 'INFERENCIAL', 'OBJETIVA', 'Triste', 'Con sueño', 'Enojado', 'Feliz', 'D', 2.50),
    (@l, '¿Por qué Tuco duerme junto a la cama?', 'INFERENCIAL', 'OBJETIVA', 'Porque quiere estar cerca de su familia', 'Porque no tiene casa', 'Porque tiene frío en el patio', 'Porque quiere comer', 'A', 2.50),
    (@l, '¿Te gustaría tener una mascota como Tuco? ¿Por qué?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00),
    (@l, '¿Cómo cuidarías a una mascota? Cuéntalo con tus palabras.', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00);

-- 1.º grado · MEDIA
INSERT INTO lecturas (titulo, grado, area_tematica, dificultad, contenido, docente_id, activo)
SELECT 'La lluvia en la chacra', 1, 'Naturaleza', 'MEDIA', 'Hoy llovió mucho en la chacra de mi abuelo. Las nubes eran grises y se escuchaban truenos. Mi abuelo sonrió porque la lluvia ayuda a que crezcan las papas. Mi abuela guardó la ropa y yo ayudé a cerrar las ventanas. Cuando paró la lluvia, salió un arcoíris en el cielo.', id, TRUE FROM usuarios WHERE username = 'docente.1';
SET @l = LAST_INSERT_ID();
INSERT INTO preguntas (lectura_id, enunciado, nivel_comprension, tipo_pregunta, opcion_a, opcion_b, opcion_c, opcion_d, respuesta_correcta, puntaje) VALUES
    (@l, '¿Dónde llovió mucho?', 'LITERAL', 'OBJETIVA', 'En la ciudad', 'En la chacra del abuelo', 'En la playa', 'En el colegio', 'B', 2.50),
    (@l, '¿Qué apareció en el cielo cuando paró la lluvia?', 'LITERAL', 'OBJETIVA', 'Una estrella', 'La luna', 'Un arcoíris', 'Un avión', 'C', 2.50),
    (@l, '¿Por qué el abuelo sonrió?', 'INFERENCIAL', 'OBJETIVA', 'Porque la lluvia ayuda a las papas a crecer', 'Porque se mojó', 'Porque tenía hambre', 'Porque vio a su nieto', 'A', 2.50),
    (@l, '¿Por qué la abuela guardó la ropa?', 'INFERENCIAL', 'OBJETIVA', 'Para viajar', 'Para que no se mojara', 'Para regalarla', 'Porque estaba sucia', 'B', 2.50),
    (@l, '¿Crees que la lluvia es buena o mala? Explica tu respuesta.', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00),
    (@l, 'Si estuvieras en la chacra, ¿cómo ayudarías a tu familia cuando llueve?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00);

-- 1.º grado · ALTA
INSERT INTO lecturas (titulo, grado, area_tematica, dificultad, contenido, docente_id, activo)
SELECT 'El pastorcito y su llama', 1, 'Cuentos andinos', 'ALTA', 'Quispe era un pastorcito que cuidaba a su llama Wayra en lo alto de la montaña. Una tarde, Wayra se alejó siguiendo el sonido del agua. Quispe la buscó entre las rocas y la llamó muchas veces, pero no respondía. Cuando cayó la noche, vio una luz pequeña: era Wayra, parada junto a un manantial, tomando agua fresca. Quispe la abrazó y le dijo: «La próxima vez, no te alejes sin avisarme». Desde ese día, caminaron siempre juntos.', id, TRUE FROM usuarios WHERE username = 'docente.1';
SET @l = LAST_INSERT_ID();
INSERT INTO preguntas (lectura_id, enunciado, nivel_comprension, tipo_pregunta, opcion_a, opcion_b, opcion_c, opcion_d, respuesta_correcta, puntaje) VALUES
    (@l, '¿Cómo se llamaba la llama?', 'LITERAL', 'OBJETIVA', 'Quispe', 'Wayra', 'Tuco', 'Inti', 'B', 2.50),
    (@l, '¿Dónde encontró Quispe a su llama?', 'LITERAL', 'OBJETIVA', 'Junto a un manantial', 'En su casa', 'Dentro de una cueva', 'En la escuela', 'A', 2.50),
    (@l, '¿Por qué Wayra se alejó?', 'INFERENCIAL', 'OBJETIVA', 'Porque estaba enojada', 'Porque quería jugar con otros animales', 'Porque tenía sed y siguió el sonido del agua', 'Porque se perdió en la ciudad', 'C', 2.50),
    (@l, '¿Cómo se sintió Quispe cuando la encontró?', 'INFERENCIAL', 'OBJETIVA', 'Aliviado y contento', 'Aburrido', 'Molesto con el agua', 'Con miedo a la noche', 'A', 2.50),
    (@l, '¿Qué habrías hecho tú si no encontraras a tu mascota? ¿Por qué?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00),
    (@l, '¿Crees que Quispe hizo bien en decirle a Wayra que no se alejara? Explica.', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00);

-- 2.º grado · BAJA
INSERT INTO lecturas (titulo, grado, area_tematica, dificultad, contenido, docente_id, activo)
SELECT 'El mercado de mi barrio', 2, 'Vida cotidiana', 'BAJA', 'Los sábados voy con mi mamá al mercado. Allí hay frutas, verduras y pan recién hecho. Doña Rosa vende manzanas y plátanos. Mi mamá elige las frutas más frescas y las pone en una bolsa de tela. Antes de volver a casa, compramos pan caliente para el desayuno.', id, TRUE FROM usuarios WHERE username = 'docente.2';
SET @l = LAST_INSERT_ID();
INSERT INTO preguntas (lectura_id, enunciado, nivel_comprension, tipo_pregunta, opcion_a, opcion_b, opcion_c, opcion_d, respuesta_correcta, puntaje) VALUES
    (@l, '¿Qué día van al mercado?', 'LITERAL', 'OBJETIVA', 'El lunes', 'El viernes', 'El sábado', 'El domingo', 'C', 2.50),
    (@l, '¿Qué vende doña Rosa?', 'LITERAL', 'OBJETIVA', 'Pan y queso', 'Manzanas y plátanos', 'Zapatos', 'Flores', 'B', 2.50),
    (@l, '¿Por qué la mamá usa una bolsa de tela?', 'INFERENCIAL', 'OBJETIVA', 'Porque es más bonita y se puede usar muchas veces', 'Porque no tiene dinero', 'Porque la bolsa es pesada', 'Porque le gusta el color', 'A', 2.50),
    (@l, '¿Para qué compran pan caliente?', 'INFERENCIAL', 'OBJETIVA', 'Para regalarlo', 'Para el desayuno', 'Para vender', 'Para el almuerzo de la vecina', 'B', 2.50),
    (@l, '¿Qué fruta te gusta más y por qué?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00),
    (@l, '¿Crees que es bueno usar bolsas de tela en lugar de bolsas de plástico? Explica.', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00);

-- 2.º grado · MEDIA
INSERT INTO lecturas (titulo, grado, area_tematica, dificultad, contenido, docente_id, activo)
SELECT 'Las abejas trabajadoras', 2, 'Ciencia y ambiente', 'MEDIA', 'Las abejas viven en grupos llamados colmenas. En cada colmena hay una reina, que pone los huevos, y muchas obreras, que buscan el néctar de las flores. Con el néctar fabrican miel. Mientras viajan de flor en flor, las abejas llevan polen de una planta a otra, y así ayudan a que nazcan frutos y semillas. Sin abejas, tendríamos menos frutas y verduras.', id, TRUE FROM usuarios WHERE username = 'docente.2';
SET @l = LAST_INSERT_ID();
INSERT INTO preguntas (lectura_id, enunciado, nivel_comprension, tipo_pregunta, opcion_a, opcion_b, opcion_c, opcion_d, respuesta_correcta, puntaje) VALUES
    (@l, '¿Cómo se llama el lugar donde viven las abejas?', 'LITERAL', 'OBJETIVA', 'Nido', 'Colmena', 'Cueva', 'Madriguera', 'B', 2.50),
    (@l, '¿Qué hace la reina?', 'LITERAL', 'OBJETIVA', 'Busca el néctar', 'Cuida las flores', 'Pone los huevos', 'Fabrica la miel', 'C', 2.50),
    (@l, '¿Por qué son importantes las abejas para las plantas?', 'INFERENCIAL', 'OBJETIVA', 'Porque se comen las hojas', 'Porque llevan polen y ayudan a que nazcan frutos', 'Porque riegan las flores', 'Porque dan sombra', 'B', 2.50),
    (@l, '¿Qué pasaría si desaparecieran las abejas?', 'INFERENCIAL', 'OBJETIVA', 'Habría menos frutas y verduras', 'Habría más miel', 'Las flores serían más grandes', 'Nada cambiaría', 'A', 2.50),
    (@l, '¿Qué harías para proteger a las abejas de tu comunidad?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00),
    (@l, '¿Por qué crees que el texto dice que las abejas son «trabajadoras»? Da una razón.', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00);

-- 2.º grado · ALTA
INSERT INTO lecturas (titulo, grado, area_tematica, dificultad, contenido, docente_id, activo)
SELECT 'El río que perdió su voz', 2, 'Cuentos y fábulas', 'ALTA', 'Hace mucho tiempo, un río cantaba todas las mañanas y los animales despertaban con su música. Pero un día, los pobladores arrojaron basura al agua y el río se llenó de bolsas y botellas. Poco a poco su canto se apagó y los peces se enfermaron. Una niña llamada Killa reunió a sus compañeros y, con guantes y canastas, limpiaron la orilla durante varios sábados. Cuando el agua volvió a correr limpia, el río recuperó su voz y cantó más fuerte que nunca. Desde entonces, cada familia cuida el río como a un amigo.', id, TRUE FROM usuarios WHERE username = 'docente.2';
SET @l = LAST_INSERT_ID();
INSERT INTO preguntas (lectura_id, enunciado, nivel_comprension, tipo_pregunta, opcion_a, opcion_b, opcion_c, opcion_d, respuesta_correcta, puntaje) VALUES
    (@l, '¿Cómo se llamaba la niña que organizó la limpieza?', 'LITERAL', 'OBJETIVA', 'Rosa', 'Wayra', 'Killa', 'Inti', 'C', 2.50),
    (@l, '¿Qué arrojaron los pobladores al río?', 'LITERAL', 'OBJETIVA', 'Piedras', 'Basura', 'Flores', 'Arena', 'B', 2.50),
    (@l, '¿Por qué el río dejó de cantar?', 'INFERENCIAL', 'OBJETIVA', 'Porque no tenía agua', 'Porque estaba contaminado', 'Porque era de noche', 'Porque los animales se fueron', 'B', 2.50),
    (@l, '¿Qué enseñanza deja la lectura?', 'INFERENCIAL', 'OBJETIVA', 'Que los ríos cantan solos', 'Que el trabajo en grupo puede reparar el daño al ambiente', 'Que solo los niños cuidan el agua', 'Que la basura desaparece sola', 'B', 2.50),
    (@l, '¿Qué podrías hacer tú para que los ríos y lagunas de tu comunidad estén limpios?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00),
    (@l, '¿Crees que los pobladores actuaron bien al principio? ¿Por qué?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00);

-- 3.º grado · BAJA
INSERT INTO lecturas (titulo, grado, area_tematica, dificultad, contenido, docente_id, activo)
SELECT 'La feria del pueblo', 3, 'Costumbres y tradiciones', 'BAJA', 'Cada año, en agosto, mi pueblo celebra su feria. Las calles se llenan de colores: hay banderines, música y puestos de comida. Las señoras preparan pachamanca y los jóvenes bailan danzas tradicionales con trajes de muchos colores. Mi abuelo me llevó a ver a los artesanos, quienes tejían mantas con lana de alpaca. Fue un día alegre que quiero repetir el próximo año.', id, TRUE FROM usuarios WHERE username = 'docente.3';
SET @l = LAST_INSERT_ID();
INSERT INTO preguntas (lectura_id, enunciado, nivel_comprension, tipo_pregunta, opcion_a, opcion_b, opcion_c, opcion_d, respuesta_correcta, puntaje) VALUES
    (@l, '¿En qué mes se celebra la feria?', 'LITERAL', 'OBJETIVA', 'Junio', 'Agosto', 'Diciembre', 'Marzo', 'B', 2.50),
    (@l, '¿Con qué materiales tejían los artesanos?', 'LITERAL', 'OBJETIVA', 'Con algodón', 'Con plástico', 'Con lana de alpaca', 'Con cuero', 'C', 2.50),
    (@l, '¿Por qué el narrador quiere repetir la experiencia?', 'INFERENCIAL', 'OBJETIVA', 'Porque fue un día alegre', 'Porque no tenía tareas', 'Porque ganó un premio', 'Porque estaba cansado', 'A', 2.50),
    (@l, '¿Qué muestra la feria sobre el pueblo?', 'INFERENCIAL', 'OBJETIVA', 'Que no tiene costumbres', 'Que conserva y celebra sus tradiciones', 'Que tiene pocos habitantes', 'Que no le gusta la música', 'B', 2.50),
    (@l, '¿Qué tradición de tu comunidad te gustaría que nunca se pierda? Explica por qué.', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00),
    (@l, '¿Es importante que los jóvenes aprendan las danzas tradicionales? Fundamenta tu respuesta.', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00);

-- 3.º grado · MEDIA
INSERT INTO lecturas (titulo, grado, area_tematica, dificultad, contenido, docente_id, activo)
SELECT 'Los beneficios de la quinua', 3, 'Salud y alimentación', 'MEDIA', 'La quinua es un grano que se cultiva en los Andes desde hace miles de años. Es muy nutritiva porque contiene proteínas, fibra y minerales como el hierro. Por eso se recomienda en el desayuno de los niños y en las comidas de los deportistas. Además, la quinua resiste el frío y la poca lluvia, lo que permite que crezca en tierras donde otros cultivos no se desarrollan. Hoy se vende en muchos países y los agricultores andinos se sienten orgullosos de ella.', id, TRUE FROM usuarios WHERE username = 'docente.3';
SET @l = LAST_INSERT_ID();
INSERT INTO preguntas (lectura_id, enunciado, nivel_comprension, tipo_pregunta, opcion_a, opcion_b, opcion_c, opcion_d, respuesta_correcta, puntaje) VALUES
    (@l, '¿Dónde se cultiva la quinua desde hace miles de años?', 'LITERAL', 'OBJETIVA', 'En la selva', 'En los Andes', 'En la costa', 'En el desierto', 'B', 2.50),
    (@l, '¿Qué nutrientes contiene la quinua?', 'LITERAL', 'OBJETIVA', 'Solo azúcar', 'Proteínas, fibra y minerales', 'Grasas y sal', 'Vitaminas artificiales', 'B', 2.50),
    (@l, '¿Por qué es valioso que la quinua resista el frío?', 'INFERENCIAL', 'OBJETIVA', 'Porque puede crecer donde otros cultivos no crecen', 'Porque se vende más cara', 'Porque es más suave', 'Porque no necesita agricultores', 'A', 2.50),
    (@l, '¿Por qué los agricultores se sienten orgullosos de la quinua?', 'INFERENCIAL', 'OBJETIVA', 'Porque es fácil de cocinar', 'Porque es un producto andino valorado en otros países', 'Porque no necesita cuidado', 'Porque es dulce', 'B', 2.50),
    (@l, '¿Cómo podrías incluir la quinua en tu alimentación diaria? Propón una idea.', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00),
    (@l, '¿Crees que se deben proteger los cultivos andinos? Justifica tu opinión.', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00);

-- 3.º grado · ALTA
INSERT INTO lecturas (titulo, grado, area_tematica, dificultad, contenido, docente_id, activo)
SELECT 'El puente de Q’eswachaka', 3, 'Patrimonio cultural', 'ALTA', 'Cada año, cuatro comunidades del Cusco se reúnen para renovar el puente Q’eswachaka, una estructura colgante tejida con paja que cruza el río Apurímac. Los hombres trenzan gruesas sogas con ichu mientras las mujeres preparan ofrendas y alimentos. Los maestros constructores, llamados chakaruwaq, unen las sogas con precisión, sin usar clavos ni metal. En tres días, el viejo puente cae al río y uno nuevo ocupa su lugar. Esta tradición, heredada de los incas, une a las comunidades y recuerda que el trabajo colectivo mantiene vivo el patrimonio.', id, TRUE FROM usuarios WHERE username = 'docente.3';
SET @l = LAST_INSERT_ID();
INSERT INTO preguntas (lectura_id, enunciado, nivel_comprension, tipo_pregunta, opcion_a, opcion_b, opcion_c, opcion_d, respuesta_correcta, puntaje) VALUES
    (@l, '¿Con qué material se teje el puente?', 'LITERAL', 'OBJETIVA', 'Con metal', 'Con paja o ichu', 'Con madera', 'Con cuero', 'B', 2.50),
    (@l, '¿Cuántas comunidades participan en la renovación?', 'LITERAL', 'OBJETIVA', 'Dos', 'Tres', 'Cuatro', 'Seis', 'C', 2.50),
    (@l, '¿Por qué se renueva el puente cada año?', 'INFERENCIAL', 'OBJETIVA', 'Porque la paja se deteriora y debe reemplazarse', 'Porque a los niños les gusta', 'Porque es muy grande', 'Porque se llevó el río', 'A', 2.50),
    (@l, '¿Qué valor transmite esta tradición?', 'INFERENCIAL', 'OBJETIVA', 'La competencia entre comunidades', 'La importancia del trabajo colectivo', 'El uso del metal', 'La rapidez en construir', 'B', 2.50),
    (@l, '¿Qué crees que pasaría con esta tradición si los jóvenes no participaran? Explica.', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00),
    (@l, '¿Por qué es importante conservar el patrimonio cultural de nuestro país?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00);

-- 4.º grado · BAJA
INSERT INTO lecturas (titulo, grado, area_tematica, dificultad, contenido, docente_id, activo)
SELECT 'Un día en la biblioteca', 4, 'Educación', 'BAJA', 'La biblioteca de mi colegio abre todos los días a las ocho de la mañana. Hay estantes con cuentos, enciclopedias y revistas. La bibliotecaria, la señora Marta, nos enseña a cuidar los libros: debemos tener las manos limpias y no doblar las páginas. Los viernes organiza la hora del cuento, donde los estudiantes leemos en voz alta. Yo me llevé prestado un libro de animales y prometí devolverlo en una semana.', id, TRUE FROM usuarios WHERE username = 'docente.4';
SET @l = LAST_INSERT_ID();
INSERT INTO preguntas (lectura_id, enunciado, nivel_comprension, tipo_pregunta, opcion_a, opcion_b, opcion_c, opcion_d, respuesta_correcta, puntaje) VALUES
    (@l, '¿A qué hora abre la biblioteca?', 'LITERAL', 'OBJETIVA', 'A las siete', 'A las ocho', 'A las nueve', 'A las diez', 'B', 2.50),
    (@l, '¿Qué se hace los viernes en la biblioteca?', 'LITERAL', 'OBJETIVA', 'Se pintan carteles', 'Se hace la hora del cuento', 'Se juega fútbol', 'Se cierran los libros', 'B', 2.50),
    (@l, '¿Por qué hay que tener las manos limpias al usar los libros?', 'INFERENCIAL', 'OBJETIVA', 'Para que no se ensucien ni se dañen', 'Para pasar las páginas más rápido', 'Porque lo manda el director', 'Para que brillen las tapas', 'A', 2.50),
    (@l, '¿Qué demuestra que el narrador es responsable?', 'INFERENCIAL', 'OBJETIVA', 'Que prometió devolver el libro en una semana', 'Que lee en voz alta', 'Que visita la biblioteca', 'Que eligió un libro de animales', 'A', 2.50),
    (@l, '¿Qué tipo de libros te gusta leer? Explica por qué.', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00),
    (@l, '¿Por qué crees que es importante tener una biblioteca en el colegio?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00);

-- 4.º grado · MEDIA
INSERT INTO lecturas (titulo, grado, area_tematica, dificultad, contenido, docente_id, activo)
SELECT 'El ciclo del agua', 4, 'Ciencia y ambiente', 'MEDIA', 'El agua de la Tierra se mueve en un ciclo que nunca termina. El calor del sol evapora el agua de los ríos, lagos y mares, y esta sube al cielo como vapor. Allí, el aire frío la convierte en pequeñas gotas que forman las nubes; este proceso se llama condensación. Cuando las nubes se cargan, el agua cae en forma de lluvia, granizo o nieve. Parte de esa agua se filtra en el suelo y otra parte regresa a los ríos y al mar, y el ciclo vuelve a empezar. Gracias a este proceso, el agua se renueva y puede ser usada por los seres vivos.', id, TRUE FROM usuarios WHERE username = 'docente.4';
SET @l = LAST_INSERT_ID();
INSERT INTO preguntas (lectura_id, enunciado, nivel_comprension, tipo_pregunta, opcion_a, opcion_b, opcion_c, opcion_d, respuesta_correcta, puntaje) VALUES
    (@l, '¿Qué provoca que el agua se evapore?', 'LITERAL', 'OBJETIVA', 'El viento', 'El calor del sol', 'La luna', 'La lluvia', 'B', 2.50),
    (@l, '¿Cómo se llama el proceso en que el vapor forma las nubes?', 'LITERAL', 'OBJETIVA', 'Evaporación', 'Filtración', 'Condensación', 'Precipitación', 'C', 2.50),
    (@l, '¿Por qué se dice que el ciclo «nunca termina»?', 'INFERENCIAL', 'OBJETIVA', 'Porque el agua desaparece', 'Porque el agua se transforma y vuelve a empezar', 'Porque llueve todo el año', 'Porque el sol nunca se oculta', 'B', 2.50),
    (@l, '¿Qué ocurriría si no hubiera calor del sol?', 'INFERENCIAL', 'OBJETIVA', 'Se detendría la evaporación y el ciclo', 'Llovería más', 'Habría más nubes', 'Los ríos crecerían', 'A', 2.50),
    (@l, '¿Qué acciones diarias podrías hacer para cuidar el agua? Propón dos y explica por qué.', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00),
    (@l, 'Si el agua se renueva con el ciclo, ¿es necesario ahorrarla? Fundamenta tu postura.', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00);

-- 4.º grado · ALTA
INSERT INTO lecturas (titulo, grado, area_tematica, dificultad, contenido, docente_id, activo)
SELECT 'Los guardianes de la laguna', 4, 'Ambiente y comunidad', 'ALTA', 'En una comunidad alto andina, la laguna Yanacocha era la principal fuente de agua para los cultivos. Con el paso de los años, el hielo de los nevados se derritió y el nivel de la laguna bajó. Los comuneros se reunieron y acordaron construir pequeños diques de piedra para retener el agua de lluvia y sembrar plantas nativas alrededor, cuyas raíces conservan la humedad. Los niños de la escuela se convirtieron en «guardianes»: medían el nivel del agua cada semana y anotaban los resultados en un cuaderno. Tras dos años, la laguna recuperó parte de su volumen y los cultivos volvieron a ser abundantes. La experiencia demostró que la ciencia y los saberes de la comunidad pueden trabajar juntos.', id, TRUE FROM usuarios WHERE username = 'docente.4';
SET @l = LAST_INSERT_ID();
INSERT INTO preguntas (lectura_id, enunciado, nivel_comprension, tipo_pregunta, opcion_a, opcion_b, opcion_c, opcion_d, respuesta_correcta, puntaje) VALUES
    (@l, '¿Qué construyeron los comuneros para retener el agua?', 'LITERAL', 'OBJETIVA', 'Pozos de metal', 'Diques de piedra', 'Canales de cemento', 'Casas de adobe', 'B', 2.50),
    (@l, '¿Qué hacían los niños guardianes cada semana?', 'LITERAL', 'OBJETIVA', 'Pescaban en la laguna', 'Medían el nivel del agua', 'Sembraban papas', 'Cantaban a la laguna', 'B', 2.50),
    (@l, '¿Por qué bajó el nivel de la laguna?', 'INFERENCIAL', 'OBJETIVA', 'Porque se derritió el hielo de los nevados que la alimentaba', 'Porque los niños la secaron', 'Porque llovió demasiado', 'Porque se construyeron casas', 'A', 2.50),
    (@l, '¿Qué se puede concluir de la experiencia?', 'INFERENCIAL', 'OBJETIVA', 'Que los problemas ambientales no tienen solución', 'Que unir ciencia y saberes locales da buenos resultados', 'Que solo los adultos pueden ayudar', 'Que las plantas nativas no sirven', 'B', 2.50),
    (@l, '¿Qué otras acciones propondrías para proteger las fuentes de agua de tu región? Fundamenta.', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00),
    (@l, '¿Crees que los niños deben participar en proyectos ambientales? Sustenta tu opinión con una idea del texto.', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00);

-- 5.º grado · BAJA
INSERT INTO lecturas (titulo, grado, area_tematica, dificultad, contenido, docente_id, activo)
SELECT 'El deporte en equipo', 5, 'Valores y deporte', 'BAJA', 'Practicar un deporte en equipo, como el vóley o el fútbol, enseña a los niños a colaborar. En un equipo cada jugador tiene una función, y para ganar todos deben escuchar a sus compañeros y respetar las reglas. Cuando se pierde un partido, se aprende a aceptar la derrota sin culpar a nadie y a mejorar con la práctica. Además, el deporte mantiene sano el cuerpo y alegra el ánimo. Por eso muchos colegios incluyen estas actividades en su horario semanal.', id, TRUE FROM usuarios WHERE username = 'docente.5';
SET @l = LAST_INSERT_ID();
INSERT INTO preguntas (lectura_id, enunciado, nivel_comprension, tipo_pregunta, opcion_a, opcion_b, opcion_c, opcion_d, respuesta_correcta, puntaje) VALUES
    (@l, '¿Qué ejemplos de deportes en equipo menciona el texto?', 'LITERAL', 'OBJETIVA', 'Natación y tenis', 'Vóley y fútbol', 'Ajedrez y dama', 'Atletismo y boxeo', 'B', 2.50),
    (@l, '¿Qué mantiene sano el cuerpo según el texto?', 'LITERAL', 'OBJETIVA', 'El deporte', 'La televisión', 'Dormir mucho', 'Comer dulces', 'A', 2.50),
    (@l, '¿Por qué en un equipo todos deben escuchar a sus compañeros?', 'INFERENCIAL', 'OBJETIVA', 'Para que cada función se coordine y el equipo funcione', 'Para terminar rápido el partido', 'Para que ganen los más fuertes', 'Para no usar las reglas', 'A', 2.50),
    (@l, '¿Qué actitud se aprende al perder un partido?', 'INFERENCIAL', 'OBJETIVA', 'Enojarse con el árbitro', 'Aceptar la derrota y mejorar', 'Abandonar el deporte', 'Culpar a un compañero', 'B', 2.50),
    (@l, '¿Crees que todos los estudiantes deberían practicar un deporte? Argumenta.', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00),
    (@l, 'Describe una situación en la que el trabajo en equipo te ayudó a lograr algo.', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00);

-- 5.º grado · MEDIA
INSERT INTO lecturas (titulo, grado, area_tematica, dificultad, contenido, docente_id, activo)
SELECT 'Las redes sociales y los niños', 5, 'Ciudadanía digital', 'MEDIA', 'Hoy muchos niños usan internet para estudiar y comunicarse con sus amigos. Las redes sociales ofrecen ventajas: permiten compartir ideas, aprender cosas nuevas y mantener el contacto con familiares lejanos. Sin embargo, también presentan riesgos, como hablar con desconocidos, ver información falsa o pasar demasiadas horas frente a la pantalla. Por ello, los expertos recomiendan usar el internet con la guía de un adulto, no compartir datos personales y dedicar tiempo a actividades al aire libre. Usar bien la tecnología depende de saber elegir y de poner límites.', id, TRUE FROM usuarios WHERE username = 'docente.5';
SET @l = LAST_INSERT_ID();
INSERT INTO preguntas (lectura_id, enunciado, nivel_comprension, tipo_pregunta, opcion_a, opcion_b, opcion_c, opcion_d, respuesta_correcta, puntaje) VALUES
    (@l, '¿Qué ventaja de las redes sociales menciona el texto?', 'LITERAL', 'OBJETIVA', 'Permiten mantener contacto con familiares lejanos', 'Reemplazan a la escuela', 'Dan premios', 'Hacen más rápidos los exámenes', 'A', 2.50),
    (@l, '¿Qué recomiendan los expertos?', 'LITERAL', 'OBJETIVA', 'Usar internet sin supervisión', 'Compartir datos personales', 'Usar internet con la guía de un adulto', 'Pasar más horas frente a la pantalla', 'C', 2.50),
    (@l, '¿Por qué es riesgoso compartir datos personales?', 'INFERENCIAL', 'OBJETIVA', 'Porque personas desconocidas podrían hacer mal uso de ellos', 'Porque se gasta la batería', 'Porque los amigos se molestan', 'Porque el internet se vuelve lento', 'A', 2.50),
    (@l, '¿Qué quiere decir la última oración del texto?', 'INFERENCIAL', 'OBJETIVA', 'Que la tecnología es mala', 'Que usarla bien exige elegir y poner límites', 'Que no se debe usar internet', 'Que los adultos deciden todo', 'B', 2.50),
    (@l, '¿Cuántas horas crees que un niño debería usar internet al día? Justifica tu respuesta.', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00),
    (@l, '¿Qué consejos darías a un compañero para que use las redes de manera segura?', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00);

-- 5.º grado · ALTA
INSERT INTO lecturas (titulo, grado, area_tematica, dificultad, contenido, docente_id, activo)
SELECT 'El legado de los quipus', 5, 'Historia del Perú', 'ALTA', 'Antes de la llegada de los españoles, los incas no utilizaban la escritura alfabética, pero contaban con un sofisticado sistema de registro llamado quipu. Consistía en un conjunto de cuerdas de algodón o lana con nudos de distintos tipos, posiciones y colores. Los especialistas, conocidos como quipucamayocs, interpretaban estos nudos para llevar la contabilidad del imperio: censos de población, cantidad de cosechas, tributos y almacenes. Algunos investigadores sostienen que ciertos quipus podrían haber transmitido también relatos o mensajes, aunque este aspecto aún no se descifra por completo. Hoy, en algunas comunidades, se conserva la tradición de usar cuerdas anudadas para registrar el ganado, lo que demuestra que este saber ancestral sigue vivo.', id, TRUE FROM usuarios WHERE username = 'docente.5';
SET @l = LAST_INSERT_ID();
INSERT INTO preguntas (lectura_id, enunciado, nivel_comprension, tipo_pregunta, opcion_a, opcion_b, opcion_c, opcion_d, respuesta_correcta, puntaje) VALUES
    (@l, '¿Cómo se llamaban los especialistas que interpretaban los quipus?', 'LITERAL', 'OBJETIVA', 'Chasquis', 'Quipucamayocs', 'Amautas', 'Curacas', 'B', 2.50),
    (@l, '¿De qué materiales se hacían las cuerdas del quipu?', 'LITERAL', 'OBJETIVA', 'De oro y plata', 'De algodón o lana', 'De cuero y madera', 'De paja y barro', 'B', 2.50),
    (@l, '¿Por qué los quipus eran importantes para el imperio inca?', 'INFERENCIAL', 'OBJETIVA', 'Porque servían para llevar el control de población, cosechas y tributos', 'Porque eran adornos de los nobles', 'Porque reemplazaban a los caminos', 'Porque servían para pescar', 'A', 2.50),
    (@l, '¿Qué indica que aún no se descifre por completo el quipu?', 'INFERENCIAL', 'OBJETIVA', 'Que se perdió todo su significado', 'Que existe información por investigar sobre su posible uso narrativo', 'Que ya no tiene valor', 'Que fue inventado por los españoles', 'B', 2.50),
    (@l, '¿Por qué crees que es importante estudiar y conservar los saberes ancestrales como el quipu? Fundamenta.', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00),
    (@l, 'Si tuvieras que inventar un sistema para registrar información sin escribir, ¿cómo sería? Explica.', 'CRITICA', 'ABIERTA', NULL, NULL, NULL, NULL, NULL, 5.00);
