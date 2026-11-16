# Contenido de ejemplo de Huerta

Datos y textos vigentes de `a2-huerta/` tras la iteración 2 (14/11/2026). Todo es **de ejemplo y provisorio**: colectivos, personas, cifras y fechas son inventados (nombres verosímiles, localidades reales; contactos con dominios `ejemplo.org` y `ejemplo.com`). Cada pantalla lo dice en una franja «Maqueta con datos de ejemplo».

Las direcciones archivadas (`a-comunitaria`, `a1-patio`, `a3-cuaderno`, `b-tecnica`, `c-editorial`) conservan el contenido de las rondas 1 y 2 y no se actualizaron: otras cifras de la landing, otros textos en las descripciones y los mensajes, y sin las pantallas de ingresar, crear cuenta y postularme. Lo que se retiró de Huerta está en `DECISIONES.md` (parte I, §I.4).

Voz: neutra en toda la interfaz («las personas que colaboran», «quienes participan»), con una única excepción de marca en la bajada de la portada («los que saben de software», D22). Cuando se le habla a la persona, voseo («Ingresá», «Postulate», «Sumate»).

Fecha de referencia de la maqueta: lunes 9 de noviembre de 2026.

Convenciones que valen para todas las pantallas:
- **Estado de un proyecto:** «Búsqueda abierta» y «Búsqueda cerrada» son el único nombre (también en el chip de Explorar, en la leyenda del mapa y en la píldora de cada tarjeta). «Convocatoria» ya no se usa como nombre del estado.
- **Título de pestaña:** «‹Pantalla› · Código a Voluntad»: «Inicio», «Explorar proyectos», «Registro de raciones y donaciones» (la página de proyecto lleva el nombre del proyecto), «Mi actividad», «Gestionar proyecto», «Ingresar», «Crear cuenta» (con el rol elegido, «Crear tu cuenta para colaborar» o «Crear la cuenta del colectivo») y «Postularme a Back-end» (o el perfil elegido; «Postulación enviada» tras el envío).
- **Avisos:** un solo componente Banner: `.banner` es el aviso y `.banner--error`, el error. El título es un párrafo en negrita que dice el estado en palabras; el error lleva «✕» antes del título.

## Landing

- Título: «Una red que junta causas con quienes saben programar.»
- Bajada: «Los colectivos publican sus proyectos, los que saben de software se postulan y, cuando hay acuerdo, el equipo trabaja y muestra su avance. Sumate desde el lado que te toque.»
- Buscador «¿Qué querés buscar?» (campo de texto, «Ej.: biblioteca, React, Rosario») con «Buscar proyectos» y la nota «No hace falta cuenta para mirar.» El campo de provincia no está hasta que exista el filtro en el backend (D11).
- **Cifras, «al día de hoy»** (D23): solo dos, derivadas en la aplicación de los listados que ya existen: **8 proyectos** y **312 personas registradas para colaborar**. En la maqueta son de ejemplo y la página lo aclara.
- «Elegí por dónde entrar» con la línea «El colectivo ve el contacto de quien colabora recién cuando acepta su postulación.»
  - **Quiero colaborar** → «Sumarme para colaborar» (`crear-cuenta.html?rol=colaboradora`). Tres pasos: armá tu perfil, postulate a un perfil con búsqueda abierta y lugar libre, sumate al equipo cuando te acepten y seguí el avance por logros.
  - **Tengo un colectivo** → «Sumar mi colectivo» (`crear-cuenta.html?rol=colectivo`). Tres pasos: registren la organización, publiquen el proyecto con perfiles y lugares, elijan el equipo hasta completar el cupo y carguen los logros.
- «Búsquedas abiertas»: tres destacados (proyectos 1, 2 y 3 de la tabla de abajo), cada uno con la píldora «Búsqueda abierta» y «Ver proyecto», y debajo «Ver todos los proyectos».

## Perfiles (vocabulario fijo, valor del filtro entre paréntesis)

Front-end (`front`) · Back-end (`back`) · Diseño UX/UI (`diseno`) · Datos (`datos`) · Mobile (`mobile`) · Infraestructura (`infra`).

## Proyectos (número = marcador del mapa)

| # | Proyecto | Colectivo | Localidad, provincia | Búsqueda | Perfiles (libres/cupo) | Logros |
|---|---|---|---|---|---|---|
| 1 | Registro de raciones y donaciones | Comedor Los Pibes del Sur | Villa Lugano, Ciudad de Buenos Aires | Abierta | Back-end 1/2 · Front-end 0/1 · Diseño UX/UI 1/1 | 3/7 |
| 2 | Tienda en línea de la cooperativa | Cooperativa Textil La Huella | Rosario, Santa Fe | Abierta | Front-end 2/2 · Back-end 1/1 · Datos 1/1 | 1/6 |
| 3 | Catálogo y préstamos en línea | Biblioteca Popular Alas de Papel | Tandil, Buenos Aires | Abierta | Front-end 1/2 · Back-end 0/1 | 4/8 |
| 4 | Grilla y archivo de programas | Radio Comunitaria La Ronda | Guaymallén, Mendoza | Cerrada | Front-end 0/1 · Datos 0/1 | 5/6 |
| 5 | Mapa de reclamos del barrio | Asamblea Vecinal Barrio Alberdi | Córdoba, Córdoba | Abierta | Datos 1/1 · Front-end 1/1 · Mobile 1/1 | 0/5 |
| 6 | Lecturas de medidores y facturación | Cooperativa de Agua Confluencia | Neuquén, Neuquén | Cerrada | Back-end 0/2 · Infraestructura 0/1 | 2/6 |
| 7 | Calendario de siembra y turnos de huerta | Huerta Comunitaria El Algarrobo | La Banda, Santiago del Estero | Abierta | Diseño UX/UI 1/1 · Front-end 1/1 | 2/4 |
| 8 | Inscripciones a talleres y apoyo escolar | Centro Cultural Qom Lashepi | Resistencia, Chaco | Abierta | Front-end 1/1 · Back-end 1/1 · Diseño UX/UI 1/1 | 1/5 |

Descripciones cortas (una línea, para la tarjeta):
1. Hoy las raciones se anotan en un cuaderno. Queremos saber cuántas porciones servimos por día y qué donaciones entran.
2. Vendemos por WhatsApp y se pierden pedidos. Buscamos un catálogo simple con pedidos y retiro en el taller.
3. Más de 6.000 libros en fichas de papel. Queremos que las personas socias consulten y reserven desde el celular.
4. Grilla semanal y archivo de programas grabados para escuchar cuando quieras.
5. Registrar reclamos de luz, agua y calles, y verlos en un mapa para llevarlos al municipio.
6. Las lecturas de medidores se pasan a mano a una planilla. Queremos cargarlas en el recorrido y facturar sin errores.
7. Organizar qué se siembra cada mes y los turnos de riego entre quienes participan de la huerta.
8. Inscribir a quienes asisten a talleres y apoyo escolar, con aviso a las familias.

## Explorar

- Título «Explorar proyectos» y bajada «Colectivos de todo el país que necesitan una mano con su software. No hace falta cuenta para mirar.»
- Filtros como chips que se aplican solos y quedan en la URL: buscador de texto (la ayuda «La localidad se busca acá, por ejemplo «Tandil».» se ve solo en escritorio), **Perfil** (varios a la vez; en el celular se abre una hoja inferior con «Listo») y **Búsqueda abierta**. «Limpiar filtros» aparece solo con algún filtro activo. El chip de **Provincia** está fuera del DOM hasta que exista el filtro en el backend (D11).
- Contador «8 proyectos» (cambia al filtrar) y selector Lista / Mapa. El mapa es una ilustración aproximada que sigue los mismos filtros, con una leyenda («Búsqueda abierta», «Búsqueda cerrada») y una lista numerada equivalente.
- Cada tarjeta: proyecto, colectivo y localidad, descripción, perfiles con su cupo («1 libre de 2», «completo»), el estado de la búsqueda («Búsqueda abierta» o «Búsqueda cerrada») y el avance («3 de 7 logros cumplidos · 43 %»). Acción: «Ver y postularme» en las abiertas; en las cerradas, «No recibe postulaciones.» y «Ver proyecto». Las ocho llevan a la misma página de proyecto de ejemplo.
- Provincias del filtro (las que aparecen): Buenos Aires, Chaco, Ciudad de Buenos Aires, Córdoba, Mendoza, Neuquén, Santa Fe, Santiago del Estero.
- Cargando (`?cargando=1`): esqueletos y «Estamos despertando el servidor… La primera búsqueda del día puede tardar cerca de un minuto porque el servidor gratuito arranca en frío. No hace falta recargar.»
- Sin resultados (`?q=ushuaia`): «No encontramos proyectos con esos filtros. Probá con otra búsqueda, sacá algún perfil o buscá por una palabra más general.» con «Limpiar filtros» y «Volver al inicio».

## Página de proyecto (el proyecto 1)

Una sola ruta. En escritorio, todo a la vista con un índice «Ir a» (Perfiles, Equipo, Avance y logros). En el celular, las tres secciones son pestañas que muestran una por vez, con el hash en la URL.

- **Cabecera:** «Registro de raciones y donaciones», Comedor Los Pibes del Sur, Villa Lugano, Ciudad de Buenos Aires; «Búsqueda abierta» (o «Búsqueda cerrada» con `?estado=cerrada`). Disclosure «De qué se trata, horarios y enlaces»: «Hoy las raciones se anotan en un cuaderno. El comedor quiere saber cuántas porciones sirve por día y qué donaciones entran, para pedir mejor y rendir cuentas al barrio.» y «El equipo se reúne por videollamada los jueves a las 19 h. Se espera una dedicación de 4 a 6 horas por semana.»
- **El proyecto en marcha:** «3 de 7 logros cumplidos · 43 %» (barra continua), «Repositorio del código» y «Sitio en producción» (enlaces de ejemplo a `example.com`). «Tu contacto lo ve el colectivo recién cuando acepta tu postulación.» Sin sitio publicado: «Todavía no hay sitio en producción.»
- **Perfiles**, con cupo en segmentos y en texto:
  - Back-end · 1 de 2 lugares ocupados · 1 libre · Node, MongoDB, API REST · «Postularme a Back-end».
  - Front-end · 1 de 1 lugar ocupado · cupo completo · React, Accesibilidad · sin botón: «Cupo completo: 1 de 1 lugar ocupado. Este perfil no recibe postulaciones mientras no haya un lugar libre.»
  - Diseño UX/UI · 0 de 1 lugar ocupado · 1 libre · Figma, Entrevistas a personas usuarias · «Postularme a Diseño UX/UI».
  - Sin sesión: «Para postularte hace falta una cuenta.» Con la búsqueda cerrada: «El colectivo cerró la búsqueda. Este perfil no recibe postulaciones.» (y «La búsqueda está cerrada.» en los lugares libres del equipo).
- **Equipo:** «2 de 4 lugares ocupados. Quién ocupa cada lugar, por perfil.» Back-end: Federico Paz (FP), «En el equipo desde el 15 de octubre de 2026», y un lugar libre con «Ver el perfil para postularte a Back-end». Front-end: **Persona anónima**, «En el equipo desde el 10 de octubre de 2026». Diseño UX/UI: un lugar libre. Nota: «“Persona anónima”: eligió no mostrar su nombre en la página pública. El colectivo sí lo ve.» (D7)
- **Avance y logros** (3 de 7):
  1. Relevar las planillas y cuadernos actuales — «Cumplido el 12 de septiembre de 2026»
  2. Definir qué datos guarda cada ración — «Cumplido el 26 de septiembre de 2026»
  3. Alta de familias y personas que retiran — «Cumplido el 17 de octubre de 2026»
  4. Carga de donaciones recibidas — pendiente
  5. Reporte mensual para presentar en el municipio — pendiente
  6. Que quienes cocinan puedan cargar desde el celular — pendiente
  7. Capacitación al equipo del comedor — pendiente
- Las fechas de esta página van en formato largo («12 de septiembre de 2026»); las de Mi actividad y Gestionar proyecto, abreviadas.
- **Estados:** `?estado=vacio` («Este proyecto todavía no tiene perfiles. El colectivo todavía no cargó qué perfiles busca, así que por ahora no hay dónde postularse.», «Todavía no hay nadie en el equipo», «Todavía no hay logros cargados»), `cargando` («Cargando el proyecto…» con el aviso del arranque en frío), `error` («No pudimos cargar el proyecto. Puede ser un problema de conexión o del servidor. Revisá tu conexión y probá de nuevo.», con «Reintentar» y «Volver a Explorar proyectos»; un título «Página del proyecto» solo para lectores de pantalla) y `no-existe` («No encontramos este proyecto. Puede que el colectivo lo haya eliminado o que el enlace esté incompleto.»).

## Ingresar

- «Ingresar. Con el email y la contraseña de tu cuenta.» Campos Email y Contraseña (con «Mostrar contraseña»), botón «Ingresar» y, al pie, una sola vez, «¿Todavía no tenés cuenta? Crear cuenta» (los avisos de error no repiten ese enlace).
- Cuentas de ejemplo: `lucia.benitez@ejemplo.org` (persona que colabora → Mi actividad) y `lospibesdelsur@ejemplo.org` (colectivo → Gestionar proyecto), con cualquier contraseña. Otro email: aviso de error «El email o la contraseña no coinciden. Revisá los dos datos y probá de nuevo.», que recibe el foco al aparecer (sin `role="alert"`, para que se lea una sola vez).
- Error de conexión: «No pudimos conectarnos con el servidor. Puede ser la conexión o el servidor, que a veces tarda en arrancar. Lo que escribiste sigue acá.» con «Reintentar». Ingresando: el botón queda ocupado («Ingresando…»).
- Sesión vencida (`?motivo=sesion-vencida`): «Tu sesión venció. Por seguridad, las sesiones se cierran pasado un tiempo. Ingresá de nuevo para seguir.» Solo si hay a dónde volver (`?volver=`, que acepta solo páginas de la maqueta) agrega «Ingresá de nuevo y volvés a …»; si no, no promete ningún regreso (D9). Desde Postularme sin sesión, «Ingresar» lleva a `ingresar.html` con `volver` a la misma postulación.

## Crear cuenta

Elección de rol («Primero, elegí desde qué lado te sumás. Después son tres pasos cortos.») y Stepper de tres pasos, el último es el resumen con «Editar» por bloque y «Crear la cuenta» (D20).

- **Persona que colabora:** (1) Tu cuenta: email y contraseña (al menos 8 caracteres). (2) Tu perfil: alias, nombre y apellido (alguno de los tres), pronombres opcionales, presentación, habilidades (Desarrollo web con React, Back-end con Node.js, Diseño UX/UI, Bases de datos, Infraestructura y despliegue, Análisis de datos), usuario de GitHub y de GitLab, mensajes en la plataforma y medios de contacto (email, WhatsApp, SMS, medio preferido). «Los colectivos ven estos datos recién cuando te aceptan en un proyecto.» (3) Revisá y creá.
  - Preferencia de avisos: la casilla dice «Prefiero que los avisos también lleguen a mis medios de contacto», con la ayuda «Queda guardado como preferencia de tu cuenta. Para marcarla hace falta aceptar los mensajes en la plataforma y cargar al menos un medio.» No promete que se envíe nada por fuera de la plataforma. En el resumen la fila es «Preferencia de avisos por tus medios»; si falta algo, el error empieza con «Para guardar esta preferencia, …».
- **Colectivo:** (1) Tu cuenta. (2) El colectivo (así se llama el paso, con el botón «Siguiente: el colectivo»): nombre, tipo (Asociación barrial, Asamblea, Fundación, ONG), qué hace y ubicación opcional (provincia y localidad; sin localidad figura con alcance nacional). En el resumen, el bloque se llama «Colectivo» («Editar los datos del colectivo»). (3) Revisá y creá.
- Errores y estados: validación por paso con el error asociado a cada campo. Con un solo error, el foco va a ese campo; con dos o más, al resumen «Revisá estos datos antes de seguir», que los lista con un enlace a cada campo. `?estado=error` («No sabemos si la cuenta se creó… Antes de volver a intentar, probá ingresar con ese email»), `cargando` («Creando la cuenta…») y `conflicto` (el email `lucia.benitez@ejemplo.org` ya está registrado, con «Ingresar con ese email»).

## Postularme

Una pantalla, sin pasos (D8). Título «Postularme a Back-end» (o el perfil elegido) y «Revisá el perfil y lo que se comparte. Es un solo paso: al confirmar, tu postulación queda enviada.»

- **Resumen del perfil:** proyecto, colectivo, perfil, habilidades que pide (las mismas que en la página de proyecto: Back-end: Node, MongoDB, API REST; Front-end: React, Accesibilidad; Diseño UX/UI: Figma, Entrevistas a personas usuarias), lugares («1 de 2 lugares ocupados · 1 libre») y dedicación («De 4 a 6 horas por semana»).
- **Con el cupo completo** (`?perfil=front-end`) no se ofrece el envío (N-203), igual que en la página de proyecto: no hay casilla ni botón, desaparece la bajada «Es un solo paso…» y se ve el aviso «Este perfil tiene el cupo completo. Todos los lugares de Front-end están ocupados, así que no recibe postulaciones mientras no se libere uno. Mirá los otros perfiles del proyecto.» con «Ver los otros perfiles». El cupo completo gana sobre los demás estados.
- **Qué se comparte y cuándo:** «Al postularte», «El colectivo ve tus habilidades y tu nombre.» (con la casilla anónima marcada: «El colectivo ve tus habilidades, pero no tu nombre.»); «Si te aceptan», «El colectivo ve tu contacto.» (según la API, la que guarda medios de contacto es la persona que colabora; al aceptar se habilita el acceso del colectivo a ese contacto. Ya no se promete que la persona vea «contactos del equipo» al postularse).
- **Postularme de forma anónima** (casilla opcional, D5): «Es opcional. Si la elegís, el colectivo no ve tu nombre hasta que te acepte y, si te aceptan, en la página pública del proyecto aparecés como “Persona anónima”. Tus habilidades las ve igual.»
- Botón «Postularme a Back-end» (la etiqueta sigue al perfil elegido). Éxito: título «Postulación enviada» y bloque «Qué sigue»: «Te postulaste a Back-end en Registro de raciones y donaciones. Quedó pendiente: el colectivo todavía no respondió.», con «Ver mi actividad» y «Volver al proyecto».
- Estados: cargando; error al enviar («No pudimos confirmar tu postulación. Se cortó la conexión y no sabemos si se guardó. Revisá en Mi actividad si figura. Si no está, reintentá el envío con el botón de abajo: lo que elegiste se conserva.», con «Revisar en Mi actividad»; el reintento va por el botón de abajo (`#enviar`), que mientras dura el error dice «Reintentar el envío» y es la única acción principal); sin sesión («Para postularte, ingresá con tu cuenta. Las postulaciones las envían las personas que colaboran. Ingresá o sumate para colaborar.», con «Ingresar» y «Sumarme para colaborar») y sesión de colectivo («Esta cuenta es de un colectivo», con «Ingresar con otra cuenta» e «Ir a mis proyectos»); perfil inexistente; y un conflicto por cada caso del backend: ya postulada, rechazada, dada de baja, búsqueda cerrada («El proyecto no recibe postulaciones ahora»), proyecto finalizado y habilidades que no cubren el perfil; más el cupo completo, descripto arriba.
- Navegación en el celular: con sesión de persona que colabora, la misma barra que Mi actividad (Explorar, Mi actividad, Mensajes con «2 sin leer» y Cuenta); con sesión de colectivo, la barra del colectivo (Mis proyectos, Personas y Cuenta).

## Persona con sesión: colaboradora

Lucía Benítez · Front-end · Quilmes, Buenos Aires · iniciales LB. «Hola, Lucía. Acá ves cómo van tus postulaciones y lo que te escribieron los colectivos.»

Navegación: en el celular, barra inferior con Explorar, Mi actividad, Mensajes (con contador en número y en texto: «Mensajes, 2 sin leer»; lleva a la pestaña `#tab-mensajes`) y Cuenta (lleva a `#cuenta`, el bloque «Tu cuenta» del final de la página). En escritorio, la cabecera con Explorar proyectos, Mi actividad y Salir.

### Mis postulaciones
4 postulaciones: 2 pendientes, 1 aceptada y 1 rechazada. «Podés retirar una postulación mientras esté pendiente.»

| Proyecto | Colectivo · perfil | Estado | Fecha | Qué muestra |
|---|---|---|---|---|
| Registro de raciones y donaciones | Comedor Los Pibes del Sur · Front-end | Pendiente | Enviada el 3/11/2026 | «El colectivo todavía no respondió. Si te acepta, ve tu contacto para coordinar.» · Retirar postulación |
| Tienda en línea de la cooperativa | Cooperativa Textil La Huella · Front-end · **anónima** | Pendiente | Enviada el 6/11/2026 | «Te postulaste de forma anónima: el colectivo no ve tu nombre hasta que te acepte. …» · Retirar postulación |
| Catálogo y préstamos en línea | Biblioteca Popular Alas de Papel · Front-end · **anónima** | Aceptada | Aceptada el 28/10/2026 | «Ahora que te aceptaron, el colectivo ve tu nombre y tu contacto para coordinar con vos; en la página pública del proyecto figurás como “Persona anónima”.» |
| Grilla y archivo de programas | Radio Comunitaria La Ronda · Datos | Rechazada | Respondida el 20/10/2026 | Sin motivo (la API no guarda el motivo del rechazo) · Explorar proyectos parecidos |

- **Retirar** es directo, sin diálogo: la postulación pasa a «Retirada», el botón queda deshabilitado y aparece un aviso breve de 6 s («Retiraste tu postulación a «…»») con botón de cerrar y Esc. No se revierte en la pantalla (el backend no lo permite), pero la persona puede volver a postularse: retirar deja la postulación en CANCELADA y solo un rechazo o una baja lo impiden. El aviso no roba el foco.
- **Contacto:** la persona no ve un contacto del equipo ni hay un bloque de contactos en su actividad. Solo el colectivo ve el contacto de la persona, y recién al aceptarla (`e2c823f`, `af8108c`).
- Pestañas del área: Mis postulaciones · Mis colaboraciones («Fuera del alcance de esta maqueta: acá se listarían los proyectos donde ya sos parte del equipo.») · Mensajes (con el contador de no leídos).

### Mensajes internos (bandeja, recibidos de colectivos)
La bandeja es una lista que se expande en el lugar: al abrir un mensaje se marca como leído, y también hay un botón «Marcar como leído». Volver a marcarlo como no leído (D29) no está en la maqueta: queda para React. El contador de no leídos es el mismo (2) en la pestaña «Mensajes» y en la barra del celular de Mi actividad y de Postularme (los bocetos de `a2-huerta/bocetos/navegacion-movil/` son un registro congelado y muestran 3 de ejemplo).
1. **Nuevo** · Biblioteca Popular Alas de Papel · «¡Te damos la bienvenida al equipo!» · 8/11/2026 — «Hola Lucía, ya sos parte del catálogo en línea. El jueves 12 a las 19 h hacemos una videollamada para ordenar las primeras tareas. Te escribimos a tu contacto para pasarte el enlace.»
2. **Nuevo** · Comedor Los Pibes del Sur · «Recibimos tu postulación» · 4/11/2026 — «Gracias por postularte. Por ahora el lugar de front-end está cubierto.»
3. Leído · Biblioteca Popular Alas de Papel · «Tu postulación fue aceptada» · 28/10/2026 — «Nos encantó tu perfil. Contamos con vos para la parte del catálogo que ven las personas socias.»
4. Leído · Radio Comunitaria La Ronda · «Sobre tu postulación» · 20/10/2026 — «Cerramos la convocatoria con el cupo cubierto. Gracias por la propuesta; te recomendamos mirar la huerta de La Banda, que busca datos.»

En el celular, el último bloque de la página es «Tu cuenta» (destino «Cuenta» de la barra), con el tema y «Salir», hasta que exista la pantalla de cuenta.

## Persona con sesión: organización

Comedor Los Pibes del Sur · gestiona «Registro de raciones y donaciones» · «Búsqueda abierta» · persona que administra: Marta Gómez (iniciales MG). Cabecera con «Mis proyectos» y «Salir»; barra inferior del celular con **Mis proyectos, Personas y Cuenta**, sin «Mensajes»: la decisión (fila 22, D13, ajustada el 14/11) es que no esté hasta que exista el endpoint de mensajes enviados, y está aplicada en `gestionar-proyecto.html` y en la vista de colectivo de `postularme.html`. «Personas» todavía no tiene pantalla: lleva a la tabla de rutas del boceto de navegación móvil (`bocetos/navegacion-movil/index.html#rutas`), igual que los nombres de postulantes. «Cuenta» (nombre accesible «Cuenta de Marta Gómez, Comedor Los Pibes del Sur») lleva a `#cuenta`, el bloque «Tu cuenta» del final de la página, con el tema y «Salir».

Pestañas: Perfiles y búsquedas (sin desarrollar) · **Postulaciones** (4 pendientes) · Equipo y contactos (sin desarrollar) · **Avance y logros**.

### Postulaciones recibidas, por perfil
Se ve el nombre de cada postulante con su habilidad y la fecha, salvo de quienes eligieron postularse de forma anónima, que figuran como «Postulación anónima N». El contacto se ve recién al aceptar (D6). Cada perfil muestra «n de cupo lugares ocupados» con la barra de segmentos.

- **Back-end** · cupo 2 · 1 ocupado · 1 libre
  - Tomás Aguirre · Node, MongoDB · enviada el 2/11 · «Trabajo con Node y MongoDB; puedo dedicar 6 h por semana.» · Pendiente
  - Postulación anónima 1 · Sistemas de turnos · enviada el 5/11 · «Hice el sistema de turnos de un club de barrio.» · Pendiente (el nombre, Valentina Ríos, aparece al aceptar)
  - En el equipo: Federico Paz · desde el 15/10 · federico.paz@ejemplo.org
- **Front-end** · cupo 1 · 1 ocupado · **cupo completo**
  - Lucía Benítez · React · enviada el 3/11 · «Front-end con React; me interesa la parte que usa el equipo de cocina.» · Pendiente → **Aceptar** con `aria-disabled` y la nota: «Cupo completo (1 de 1). Para aceptar a alguien más, ampliá el cupo en Perfiles y búsquedas o desasociá a alguien en Equipo y contactos.»
  - En el equipo: Agustina Molina · Postulación anónima 1 · desde el 10/10 · se postuló de forma anónima: en la página pública figura como «Persona anónima» (D7) · agustina.molina@ejemplo.org
- **Diseño UX/UI** · cupo 1 · 0 ocupados · 1 libre
  - Postulación anónima 2 · Diseño de interfaces para organizaciones sociales · enviada el 4/11 · «Diseño interfaces para organizaciones sociales hace 3 años.» · Pendiente (el nombre, Camila Ortiz, aparece al aceptar)
  - Postulación anónima 1 · Figma, prototipos · enviada el 25/10 · rechazada el 30/10

Acciones:
- **Aceptar** es directo: cambia el estado al instante, mueve la tarjeta a «En el equipo», habilita el contacto y, si era anónima, muestra el nombre. El aviso breve («Aceptaste a Tomás Aguirre en Back-end. Ahora ves su contacto.») dura 6 s y no tiene acción para revertir.
- **Rechazar** pide confirmación en un diálogo: «¿Rechazar esta postulación? No se puede deshacer: la persona no va a poder volver a postularse a este proyecto.» («Cancelar» / «Sí, rechazar»). Después, aviso breve: «Rechazaste la postulación de … La persona lo ve en su actividad.»
- Al completarse el cupo, el otro «Aceptar» del perfil queda con `aria-disabled` y la nota visible.

### Avance y logros — 3 de 7 cumplidos (43 %)
1. Relevar las planillas y cuadernos actuales — cumplido 12/9
2. Definir qué datos guarda cada ración — cumplido 26/9
3. Alta de familias y personas que retiran — cumplido 17/10
4. Carga de donaciones recibidas — pendiente
5. Reporte mensual para presentar en el municipio — pendiente
6. Que quienes cocinan puedan cargar desde el celular — pendiente
7. Capacitación al equipo del comedor — pendiente

Acciones: marcar un logro como cumplido (se puede desmarcar), cargar un logro (título obligatorio: «Escribí un título para el logro.»), **Finalizar proyecto** y **Eliminar proyecto**, ambas con diálogo.
- Finalizar: «¿Finalizar «Registro de raciones y donaciones»?» Se cierra la convocatoria y no se reciben más postulaciones (así dice el HTML hoy, igual que «Finalizar cierra la convocatoria…» y el aviso «La convocatoria quedó cerrada.»: es un resto del nombre anterior, pendiente en `DECISIONES.md` §I.6); las 4 postulaciones pendientes se cierran sin aceptar (D10: el backend lo hará en cascada; pendiente de confirmar con Tomás); el proyecto queda como finalizado, con sus logros a la vista. «Seguir trabajando» / «Sí, finalizar».
- Eliminar: «¿Eliminar «Registro de raciones y donaciones»?» No se puede deshacer; se borra para todas las personas (el equipo de 2 personas y las 4 postulaciones pendientes dejan de verlo; se pierden los 7 logros). «Si solo querés dejar de recibir postulaciones, mejor finalizalo.» «Cancelar» / «Sí, eliminar».

Las bajas (desasociar a alguien del equipo) también piden confirmación, pero la pestaña Equipo y contactos no está desarrollada en la maqueta.
