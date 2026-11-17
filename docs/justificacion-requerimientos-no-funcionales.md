# Justificación de los requerimientos no funcionales

Código a Voluntad · grupo 7 · Entrega 3 · 16/11/2026

## Introducción

Este documento justifica cómo el front de Código a Voluntad cumple los seis lineamientos de UI del enunciado (pág. 8), en el orden en que los baja la sección 1.1 de [docs/ux/lineamientos-maqueta-iteracion-2.md](ux/lineamientos-maqueta-iteracion-2.md). Para cada uno dice qué se hizo, por qué y con qué evidencia. Lo que no se midió se dice que no se midió.

**Versión.** Las mediciones automáticas finales se hicieron sobre el commit `31c69db`, con el backend local cargado con la seed de demo. El conteo de clics por tarea se hizo antes, el mismo día, sobre el commit `3566bce`, que es la base de esa versión antes de los arreglos de accesibilidad de este cierre. Esos arreglos tocan estilos y manejo del foco, no enlaces ni recorridos, pero los clics no se volvieron a contar sobre `31c69db`.

**Cómo se midió.**

| Medición                                                               | Herramienta                                                   | Alcance                                                                                                                                                                                             |
| ---------------------------------------------------------------------- | ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Chequeo de UI sobre todas las rutas (`cypress/e2e/rutas-ui.cy.js`)     | Cypress 16.3.0 con Electron 150 (Chromium) headless, axe-core | 43 rutas o variantes (con y sin sesión, por rol, 404, sin permiso, error de red, proyecto finalizado), 5 anchos (320, 375, 768, 1280 y 1920 px), tema claro y oscuro: 430 combinaciones en 86 tests |
| El mismo chequeo con el texto al 200 % (`cypress/texto-200.config.js`) | Ídem, con la fuente por omisión del navegador en 32 px        | Las mismas 430 combinaciones                                                                                                                                                                        |
| Chequeo del catálogo de componentes (`cypress/e2e/catalogo-ui.cy.js`)  | Ídem                                                          | 63 entradas de `/catalogo`, 5 anchos, 2 temas                                                                                                                                                       |
| Recorrido con teclado                                                  | Cypress con teclas reales enviadas al navegador               | Cuatro flujos (sin sesión, persona colaboradora, colectivo, navegación general) a 1280 px; la navegación general también a 375 px                                                                   |
| Clics por tarea                                                        | Specs de Cypress de un solo uso sobre la app real             | 25 tareas del mapa del sitio: 16 con specs a 1280 y 375 px y 9 contadas leyendo el código                                                                                                           |
| Tests unitarios y de integración                                       | Vitest, con MSW para simular la API                           | 119 archivos, 2215 tests, todos pasan (`docs/evidencia/vitest.txt:6-7`)                                                                                                                             |

Cada chequeo de ruta verifica cuatro reglas: ninguna violación seria o crítica de axe-core (incluye el contraste AA; los resultados «a revisar» de axe, como el contraste que no puede calcular sobre fondos con transparencia o degradados, no se revisaron), nada desbordado de costado, controles de 44 × 44 px o más y ningún error de JavaScript. El spec no escribe en la base: corta cualquier POST, PUT, PATCH o DELETE salvo el login y el logout (`cypress/e2e/rutas-ui.cy.js:26-28`). Por eso las interacciones que escriben (enviar, confirmar, avisos de éxito, errores de validación) no se ejecutaron en el navegador; están cubiertas por los tests de Vitest con MSW.

**Resultado final**, de un vistazo:

| Corrida                 | Primera corrida                                   | Final                                                         |
| ----------------------- | ------------------------------------------------- | ------------------------------------------------------------- |
| Rutas, texto al 100 %   | 16 de 86 tests fallaban (80 de 430 combinaciones) | 86 de 86 pasan, 0 combinaciones con problemas                 |
| Rutas, texto al 200 %   | 24 de 86 tests fallaban (48 de 430 combinaciones) | 86 de 86 pasan, 0 combinaciones con problemas                 |
| Catálogo de componentes | —                                                 | 3 de 3 pasan: 63 entradas sin problemas en 5 anchos y 2 temas |

Las fallas de la primera corrida y cómo se corrigieron están en las secciones de Diseño responsivo y Accesibilidad. El resumen del log de esa primera corrida al 200 % dice 50 combinaciones y 13 rutas por un defecto del instrumento: el spec de entonces dejaba una sesión puesta en el primer test, y la portada sin sesión en tema claro se midió con sesión. Las cifras reales son las de la tabla; el defecto ya está corregido.

---

## 1. Interfaz intuitiva

> Navegación coherente; lo principal «en pocos clics». Regla: lo principal de cada rol a 3 clics o menos desde su inicio, con 3 niveles de profundidad como máximo.

### Qué se hizo

- **Los mismos destinos en todos los anchos.** En escritorio van en la cabecera; en el celular, en una barra inferior fija. Los dos salen de la misma lista (`src/layout/destinos.js`, `destinosDe` en la línea 88 y `destinosSinSesion` en la 96). Sin sesión también hay barra inferior, con Explorar, Ingresar y Crear cuenta: antes «Ingresar» quedaba escondido en un menú, a dos toques.
- **Un inicio por rol que es la sección con pendientes.** Al ingresar, la persona colaboradora va a Mis postulaciones y el colectivo a Mis proyectos (`src/layout/destinos.js:101-106`). Las rutas sin subsección redirigen a la primera sección (`src/rutas.jsx:80` y `:104`).
- **Una ruta por sección en la gestión de un proyecto**, con pestañas que son enlaces con `aria-current="page"`: el «atrás» del navegador vuelve a la sección anterior (test `src/layout/SectionNav.test.jsx:95`).
- **La página pública de un proyecto es una sola ruta.** En escritorio muestra todo con un índice de anclas; en el celular, una sección por vez como pestañas con el hash en la URL. Quien decide postularse no hace clics de más.
- **Postularse es una sola pantalla de confirmación**, sin pasos.
- **Filtros que se aplican solos y quedan en la URL**, sin botón «Aplicar» (tests `src/pages/explorar/ExploreProjects.test.jsx:90`, `:115` y `:149`: el chip aplica al elegir, recargar conserva los filtros y el paginador también).
- **Confirmación solo para lo irreversible.** «Aceptar» una postulación es directo; rechazar, dar de baja y eliminar piden confirmación en un diálogo.
- **«Enviar mensaje» directo desde la tarjeta de cada persona**, para que escribirle quede a 3 clics.
- **Al cambiar de ruta, el foco va al `<h1>` de la página nueva** (`src/layout/Layout.jsx:22-39`), así quien usa teclado o lector de pantalla sabe dónde está.

### Por qué

La navegación sigue la heurística 4 de Nielsen (consistencia y estándares): con sesión y sin sesión se navega igual, y la cabecera y la barra inferior muestran los mismos destinos. Las pestañas visibles de la gestión aplican la heurística 6 (reconocer antes que recordar): se ve en qué sección se está y qué otras hay. El diálogo antes de lo irreversible responde a las heurísticas 3 (control y libertad) y 5 (prevención de errores), y al requisito del enunciado de advertir la desanotación. Así lo registra [docs/ux/decisiones-maqueta.md](ux/decisiones-maqueta.md) (líneas 29, 30, 36 y 113). En términos de Morville, todo esto apunta a que el contenido sea encontrable: cada destino está a la vista y a un toque.

### Evidencia: clics por tarea

Los clics se contaron sobre la app real con las reglas de [docs/ux/mapa-sitio.md](ux/mapa-sitio.md), sección «Cómo se cuentan los clics». Las reglas principales son estas: cuenta cada enlace, botón, pestaña u opción que se activa; escribir y completar campos no cuenta; el botón que envía sí cuenta; abrir un diálogo y confirmarlo son 2 clics. Las tareas medidas con specs (todas menos 5, 6, 12, 15, 16, 17, 21, 22 y 23) se corrieron a 1280 y a 375 px y los conteos dieron iguales en los dos anchos; en ellas cada clic pasó por un registro del spec. Esas 9 tareas se contaron leyendo el código de la app real (`src/rutas.jsx`, `src/layout/destinos.js`, el menú de cuenta y las páginas de cada pantalla) con las mismas reglas, y no se ejecutaron en el navegador.

El clic final que enviaría o confirmaría algo se contó pero no se ejecutó, para no cambiar los datos de demo. Una red de seguridad respondía en falso a cualquier escritura, y en todas las corridas no se intentó ninguna. Las dos primeras corridas tuvieron fallas del propio spec (selectores de botones y de casillas); se corrigieron y se repitió.

El tope de cada tarea sale de los lineamientos (L), de la regla general de 3 clics (G) o de un tope propuesto en el mapa del sitio para tareas que se hacen una sola vez o son secundarias (P).

| #   | Tarea                                               | Recorrido                                                                                                                                        | Clics | Tope  | ¿Cumple?                                     |
| --- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ----- | ----- | -------------------------------------------- |
| 1   | Ver un proyecto destacado                           | Portada → tarjeta del proyecto                                                                                                                   | 1     | 3 (G) | Sí                                           |
| 2   | Explorar todos los proyectos                        | Portada → «Explorar proyectos»                                                                                                                   | 1     | 3 (G) | Sí                                           |
| 3   | Ingresar (persona colaboradora)                     | Portada → «Ingresar» → botón «Ingresar» → Mis postulaciones                                                                                      | 2     | 3 (G) | Sí                                           |
| 4   | Ingresar (colectivo)                                | Portada → «Ingresar» → botón «Ingresar» → Mis proyectos                                                                                          | 2     | 3 (G) | Sí                                           |
| 5   | Crear una cuenta para colaborar                     | Portada → «Sumarme para colaborar» → «Siguiente: tu perfil» → «Siguiente: revisar» → «Crear la cuenta» → Mis postulaciones                       | 4     | 4 (P) | Sí, contado en el código (salvedad de abajo) |
| 6   | Crear una cuenta de colectivo                       | Portada → «Sumar mi colectivo» → «Siguiente: el colectivo» → «Siguiente: revisar» → «Crear la cuenta» → Mis proyectos                            | 4     | 4 (P) | Sí, contado en el código (salvedad de abajo) |
| 7   | Postularse a un perfil de un proyecto destacado     | Portada → tarjeta → «Postularme a ‹perfil›» → botón de la confirmación                                                                           | 3     | 3 (L) | Sí, con la salvedad de abajo                 |
| 8   | Encontrar un proyecto en Explorar y postularse      | Explorar → tarjeta → «Postularme a ‹perfil›» → botón de la confirmación                                                                          | 3     | 3 (L) | Sí, con la salvedad de abajo                 |
| 9   | Postularse sin haber ingresado                      | Portada → tarjeta → «Postularme» (lleva a Ingresar) → botón «Ingresar» (vuelve a la confirmación) → botón de la confirmación                     | 4     | 4 (P) | Sí, con la salvedad de abajo                 |
| 10  | Ver el estado de mis postulaciones                  | Explorar → «Mi actividad»                                                                                                                        | 1     | 3 (G) | Sí                                           |
| 11  | Retirar una postulación                             | Mis postulaciones → «Retirar postulación…» → confirmar en el diálogo                                                                             | 2     | 3 (G) | Sí                                           |
| 12  | Dar de baja una colaboración                        | Mis postulaciones → pestaña «Mis colaboraciones» → «Dar de baja mi colaboración en ‹proyecto›» → botón «Dar de baja mi colaboración» del diálogo | 3     | 3 (L) | Sí, contado en el código (salvedad de abajo) |
| 13  | Ver mi bandeja de mensajes                          | Mis postulaciones → «Mensajes»                                                                                                                   | 1     | 1 (L) | Sí                                           |
| 14  | Leer un mensaje                                     | Mis postulaciones → «Mensajes» → abrir el mensaje (se expande en el lugar)                                                                       | 2     | 3 (G) | Sí                                           |
| 15  | Editar mis datos y habilidades                      | Mis postulaciones → menú de cuenta → «Mi perfil» → «Guardar cambios»                                                                             | 3     | 3 (G) | Sí, contado en el código (salvedad de abajo) |
| 16  | Aceptar una postulación                             | Mis proyectos → tarjeta del proyecto (abre Postulaciones recibidas, en «Pendientes») → «Aceptar»                                                 | 2     | 2 (L) | Sí, contado en el código (salvedad de abajo) |
| 17  | Rechazar una postulación                            | Mis proyectos → tarjeta del proyecto → «Rechazar» → botón «Rechazar postulación» del diálogo                                                     | 3     | 3 (L) | Sí, contado en el código (salvedad de abajo) |
| 18  | Crear y publicar un proyecto                        | Mis proyectos → «Nuevo proyecto» → «Siguiente» del paso 1 → «Siguiente» del paso 2 → «Publicar proyecto»                                         | 4     | 4 (L) | Sí                                           |
| 19  | Buscar colaboradoras por habilidad                  | Mis proyectos → «Personas» → chip «Habilidades» → una opción                                                                                     | 3     | 3 (L) | Sí                                           |
| 20  | Enviar un mensaje a una colaboradora                | Mis proyectos → «Personas» → «Enviar mensaje a ‹nombre›» → botón de envío                                                                        | 3     | 3 (G) | Sí                                           |
| 21  | Ver los contactos del equipo                        | Mis proyectos → tarjeta del proyecto → pestaña «Equipo y contactos» (los contactos se ven sin otro clic)                                         | 2     | 3 (G) | Sí, contado en el código (salvedad de abajo) |
| 22  | Desasociar a una persona del equipo                 | Mis proyectos → tarjeta del proyecto → «Equipo y contactos» → «Desasociar a ‹nombre›» → botón «Desasociar a ‹nombre›» del diálogo                | 4     | 4 (P) | Sí, contado en el código (salvedad de abajo) |
| 23  | Editar los datos de mi organización                 | Mis proyectos → menú de cuenta → «Mi organización» → «Guardar cambios»                                                                           | 3     | 3 (G) | Sí, contado en el código (salvedad de abajo) |
| 24  | Salir de un 404                                     | Página 404 → «Explorar proyectos»                                                                                                                | 1     | 3 (G) | Sí                                           |
| 25  | Retomar lo que hacía después de que venza la sesión | Sesión vencida → «Ingresar de nuevo» → botón «Ingresar» → vuelve a la pantalla de antes                                                          | 2     | 3 (G) | Sí                                           |

**Resultado.** Las 25 tareas tienen conteo y las 25 cumplen su tope. Dieciséis se midieron con specs sobre la app real y nueve (5, 6, 12, 15, 16, 17, 21, 22 y 23) se contaron leyendo el código. Ninguna pasa su tope, pero ocho de las nueve nuevas quedan justo en él, sin margen: la 5, la 6, la 12, la 15, la 16, la 17, la 22 y la 23; solo la 21 tiene margen (2 de 3). En 23 de las 25 tareas el conteo coincide con lo que preveía el mapa del sitio. Las otras dos, la 15 y la 23, dan 3 y el mapa preveía 2, porque el mapa se detiene al llegar a la pantalla y acá se suma el clic de «Guardar cambios»; con ese clic siguen dentro del tope de 3. Las tareas 7, 8 y 9 pasarían su tope si la llegada tiene que ser Mis postulaciones (salvedad de abajo).

**Salvedades que no se redondean:**

- **Tareas 7, 8 y 9.** El mapa del sitio dibuja la llegada en Mis postulaciones. La app real, después de enviar, se queda en la pantalla «Postulación enviada», que confirma lo hecho y ofrece el enlace a Mis postulaciones. No navega sola (`src/pages/postular/ApplicationSent.jsx:13-14` y `:60`). Si se toma «Postulación enviada» como llegada, los clics son 3, 3 y 4. Si la llegada tiene que ser Mis postulaciones, es un clic más: 4, 4 y 5, y las tres tareas pasarían su tope (3, 3 y 4). El propio mapa del sitio deja este punto como pendiente de validar.
- **Tareas 15 y 23.** El mapa del sitio cuenta hasta llegar a la pantalla (2 clics). Como Mi perfil y Mi organización se editan en la misma pantalla y el botón que envía cuenta, el conteo incluye «Guardar cambios»: 3 clics, dentro del tope de 3. Con la pantalla recién abierta ese botón figura deshabilitado hasta que se cambia un dato, y el conteo no suma el clic de abrir un campo, porque escribir y completar no cuentan.
- **Tareas 5, 6, 12, 15, 16, 17, 21, 22 y 23.** Se contaron leyendo el código, no ejecutando el flujo en el navegador. Los conteos suponen datos que lo permiten: un proyecto con una postulación pendiente y cupo libre (16 y 17), un proyecto con alguien en el equipo (21 y 22) y una colaboración aceptada en un proyecto que no está finalizado (12). Si el cupo del perfil está completo, «Aceptar» queda deshabilitado.
- **Tareas 7, 8, 9, 11, 18 y 20.** El último clic se contó sin ejecutarlo, así que no se vio el aviso ni la pantalla que aparece después. Sí se verificó que el botón estuviera visible y habilitado.
- **Tarea 18.** Las casillas de modalidad y de habilidad se tomaron como «completar campos» y no se contaron.
- **Tarea 25.** Además del recorrido desde la pantalla de sesión vencida, se comprobó el disparo real: con sesión, se borró la cookie y se tocó «Mensajes», y la app llevó sola a la pantalla de sesión vencida, con la vuelta a `/mensajes` en la URL.

**Profundidad.** El mapa del sitio calcula que la pantalla más honda está a 2 clics del inicio para la persona colaboradora y a 3 para el colectivo ([docs/ux/mapa-sitio.md](ux/mapa-sitio.md), sección «Profundidad»). Ese cálculo es de papel: ningún test cuenta la profundidad.

---

## 2. Aprendizaje rápido

> Patrones de ecommerce y textos que guíen cada paso. Regla: cada pantalla nombra el patrón de ecommerce que sigue.

### Qué se hizo

Cada pantalla toma un patrón de tienda en línea que la persona ya conoce (tabla de la sección 2 de los lineamientos):

| Pantalla                                  | Patrón                 | Cómo se ve en la app                                                                                                                                            |
| ----------------------------------------- | ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Portada                                   | Portada de tienda      | Buscador arriba, accesos por rol («Sumarme para colaborar», «Sumar mi colectivo») y destacados. Las cifras salen de los listados reales y dicen «al día de hoy» |
| Explorar proyectos y Buscar colaboradoras | Catálogo con filtros   | Buscador, chips de filtro, contador del tipo «Mostrando 1 a 12 de N proyectos» y paginador. En el celular, las opciones de cada chip van en una hoja inferior   |
| Página de proyecto                        | Ficha de producto      | Título, estado y avance arriba. Los perfiles son las «variantes», cada uno con su cupo y un solo botón principal «Postularme a ‹perfil›»                        |
| Confirmación de postulación               | Confirmación de pedido | Una sola pantalla con el resumen del perfil, qué se comparte y cuándo, la casilla de postulación anónima y el botón final                                       |
| Mis postulaciones                         | Mis pedidos            | Lista con el estado en palabras                                                                                                                                 |
| Mis proyectos                             | Panel de vendedor      | Lista de proyectos con estado y el botón «Nuevo proyecto»                                                                                                       |
| Alta de proyecto                          | Publicar producto      | Tres pasos con «Paso N de M» en el título                                                                                                                       |

Los textos guían sin prometer de más:

- Se sacaron los textos que prometían cosas que el backend no hace («deshacer», «se les avisa», «historial»). La pantalla «Postulación enviada» dice lo que hace la API y no promete avisos (`src/pages/postular/ApplicationSent.jsx:16-17`).
- Todo botón inactivo lleva una nota que dice por qué (`src/components/Button/Button.jsx:47-49`).
- Los nombres de los botones dicen la acción y su objeto («Postularme a ‹perfil›», «Retirar postulación a ‹proyecto›»).
- Toda la interfaz usa voz neutra.

### Por qué

Usar un patrón conocido aplica la heurística 2 de Nielsen (relación entre el sistema y el mundo real): quien compró en línea ya sabe usar un catálogo con filtros, una ficha y una confirmación. También aplica la 6 (reconocer antes que recordar). Sacar lo que prometía de más responde a la credibilidad, uno de los factores de la experiencia de Morville; el registro de decisiones lo justifica así ([docs/ux/decisiones-maqueta.md](ux/decisiones-maqueta.md), línea 40). Las notas que explican un botón inactivo acercan la heurística 10 (ayuda y documentación) a la propia pantalla, donde hace falta.

### Evidencia

- El código nombra el patrón en los comentarios de cabecera: «catálogo con filtros» en `src/pages/explorar/ExploreProjects.jsx:49`, «portada de tienda» en `src/pages/inicio/Landing.jsx:11`, «ficha de producto» en `src/pages/proyecto/ProjectView.jsx:443`, y el perfil como «variante» en `src/pages/proyecto/ProfileCard.jsx:15`. Las demás pantallas lo nombran en la tabla de los lineamientos y en las fichas de flujo de `docs/ux/flujos/`, no en el código: esa comprobación es documental.
- Test `src/pages/postular/ConfirmApplication.test.jsx:51`: la confirmación resume el perfil y dice qué se comparte y cuándo.
- Test `src/components/Button/Button.test.jsx:106`: un botón inactivo con `aria-disabled` sigue alcanzable con Tab y explica por qué.
- **No se midió** si los textos realmente guían: no hubo prueba con personas (ver «Lo que quedó sin cubrir»).

---

## 3. Feedback visual y notificaciones

> Error y confirmación en cada interacción relevante; loaders y skeletons. Regla: toda acción tiene un texto de éxito y uno de error, y toda espera de más de 300 ms muestra un esqueleto o un indicador.

### Qué se hizo

- **Esqueletos con retraso de 300 ms.** Una respuesta rápida no muestra nada; una lenta muestra el esqueleto. La región queda marcada como ocupada (`aria-busy`) desde el primer momento y un `role="status"` anuncia la carga (`src/components/Skeleton/useRetraso.js:4`, `src/components/Skeleton/Skeleton.jsx:45` y `:54`).
- **Botones que dicen que están trabajando.** Mientras envía, el botón cambia el texto («Enviando postulación…»), se marca `aria-busy` y no deja enviar dos veces (`src/components/Button/Button.jsx:76-82`).
- **Avisos breves de 6 s después de una acción** (`src/components/Toast/contexto.js:7`). No roban el foco, se pausan mientras el puntero o el foco están encima y se cierran con Esc (`src/components/Toast/Toast.jsx:63-71`). Se anuncian en una región `aria-live="polite"` (`src/components/Toast/ToastProvider.jsx:47`). No llevan «Deshacer», porque el backend no deshace.
- **Diálogo de confirmación antes de lo irreversible.** Si el envío falla, el error se muestra adentro del diálogo y el diálogo sigue abierto.
- **Errores con una frase clara.** Un único cliente HTTP (`src/api/cliente.js`) convierte cada error en una frase de `src/lib/errores.js`. Por ejemplo, si se corta la red mientras se envía, no se afirma ni que se guardó ni que no: «no sabemos si se guardó» (`src/lib/errores.js:77`).
- **El estado siempre en palabras.** Las píldoras de estado son de contorno, para no confundirse con botones. Avance y cupo muestran el valor en texto. Un mensaje sin leer dice «Sin leer», además del punto y la negrita.
- **Cada pantalla se puede ver en cada estado** (con datos, vacío, cargando, error de red, sin permiso, no existe) en el catálogo de desarrollo, con 23 entradas del grupo «Pantallas».

### Por qué

Es la heurística 1 de Nielsen, visibilidad del estado del sistema: la persona siempre sabe si algo está cargando, si salió bien o si falló. Las frases de error aplican la heurística 9 (ayudar a reconocer, diagnosticar y recuperarse de errores): dicen qué pasó y qué hacer, sin códigos. El diálogo antes de lo irreversible es la heurística 5 (prevención de errores). Que el aviso no robe el foco y se pueda pausar es parte de la accesibilidad (ver la sección 5).

### Evidencia

- Tests de Vitest: `src/components/Skeleton/Skeleton.test.jsx:21` y `:61` (el esqueleto espera 300 ms), `src/components/Toast/Toast.test.jsx:61`, `:72`, `:84` y `:100` (no roba el foco, se va a los 6 s, se pausa con el puntero, Esc lo cierra), `src/components/Button/Button.test.jsx:146` y `:163` (estado de envío), `src/components/ConfirmDialog/ConfirmDialog.test.jsx:134` y `:165` (no se cierra mientras envía; el error queda adentro).
- Errores de envío probados con MSW: `src/pages/postular/ConfirmApplication.test.jsx:327` (corte de red al enviar), `:345` (error del servidor sin código) y `:358` (sesión vencida al enviar).
- El chequeo de rutas recorrió el estado de error de red de Explorar (`/proyectos` con la red cortada) en los 5 anchos y los 2 temas, sin problemas, al 100 % y al 200 % (`docs/evidencia/rutas-texto-normal.txt:44-50` y `docs/evidencia/rutas-texto-200.txt:44-50`).
- **Arreglo de esta entrega.** En el recorrido con teclado, «Reintentar» de Explorar perdía el foco: al reintentar, el aviso se reemplazaba por el esqueleto, el botón desaparecía y el foco caía en `<body>`. Ahora el aviso y el botón quedan montados mientras reintenta, con «Reintentando…» y `aria-busy`. Al llegar la lista, el foco pasa al título «Proyectos». Lo prueban los tests `src/pages/explorar/ExploreProjects.test.jsx:376` y `:405`; el primero falla con el código anterior.
- **No se midió en el navegador:** los 300 ms solo se prueban con temporizadores simulados en Vitest. Tampoco se vieron en el navegador los avisos de éxito ni los errores de validación, porque el chequeo no ejecuta escrituras.

---

## 4. Diseño responsivo

> Completamente funcional en escritorio, tableta y celular. Regla: sin desborde entre 320 y 1920 px, y la acción principal a la vista sin scroll a 360×640.

### Qué se hizo

- **Tres quiebres, en em**, definidos como tokens: 30em, 48em y 64em (`src/styles/tokens.css:307-309`). Al estar en em, siguen al tamaño de texto que elige la persona.
- **En el celular, barra inferior fija con los destinos** al alcance del pulgar; en escritorio, los mismos destinos en la cabecera.
- **Filtros que se adaptan:** en el celular, las opciones de cada chip van en una hoja inferior con «Listo»; en escritorio, en un desplegable. La ayuda de los filtros solo se muestra en escritorio, porque en el celular empujaba los resultados.
- **Página de proyecto:** en escritorio todo a la vista; en el celular, una sección por vez.
- **Pestañas de la gestión en una fila con scroll horizontal**, nunca apiladas.
- **Con el texto muy grande** (por debajo de 20em de ancho, a lo que solo se llega con el texto agrandado o con zoom), la barra inferior deja de estar fija y pasa al final de la página (`src/layout/MobileNav.module.css:24-26`, token `--medida-quiebre-texto-grande` en `src/styles/tokens.css:310`). El pie y los avisos tampoco reservan lugar para esa barra en ese caso. El costo: con el texto muy grande, la navegación no siempre queda a la vista.
- **Los chips de filtro se parten en líneas desde 30em** en vez de deslizarse de costado (`src/components/FilterChip/FilterBar.module.css:39`). Al enfocar un chip con el teclado, la fila lo trae entero a la vista (`src/components/FilterChip/FilterBar.jsx:69`); la fila se mueve sola solo con el foco de teclado, no con el clic.

### Por qué

Los quiebres en em y el comportamiento con texto grande cumplen dos criterios de WCAG 2.1 nivel AA: 1.4.10 (contenido que se adapta, sin scroll en dos direcciones) y 1.4.4 (texto agrandado al 200 % sin perder contenido ni funciones). La barra inferior y la hoja de filtros ponen las acciones donde llega el pulgar, el patrón de navegación de las apps de celular.

### Evidencia

- **Texto al 100 %.** En la primera corrida fallaban 16 de 86 tests, 80 de las 430 combinaciones, todas por la misma causa: el enlace «Ver la página pública del proyecto» del marco de la gestión medía 242 × 19 px a 320 y 375 px y 226,9 × 18 px desde 768 px (`docs/evidencia/rutas-100-previa.txt:254-255`, `:404` y `:454-455`). Se le dio un alto mínimo de 44 px con el token `--toque-minimo` (`src/pages/ProjectManagementLayout.module.css:8`). Corrida final: 86 de 86 tests, 430 combinaciones medidas, 0 con problemas (`docs/evidencia/rutas-texto-normal.txt:371` y `:422`).
- **Texto al 200 % real.** El 200 % se simula subiendo la fuente por omisión del navegador a 32 px (`cypress/texto-200.config.js`). Así también se mueven los media queries en em, como con el ajuste real del navegador. En la primera corrida con este método fallaban 24 de 86 tests, 48 combinaciones en 12 rutas, todas por desborde de costado (`docs/evidencia/rutas-200-previa.txt:490-491` y `:540-541`, donde el log dice 25 tests, 50 combinaciones y 13 rutas). Las del log incluyen un caso falso por un defecto del instrumento, ya corregido: el spec dejaba puesta una sesión en el primer test y la portada sin sesión en tema claro se midió con sesión. Ahora esa portada sí se mide sin sesión: el spec borra las cookies y exige que la consulta de sesión dé 401. Había dos causas. La primera: con sesión, el ícono de «Cuenta» de la barra inferior quedaba más ancho que su columna y terminaba a 330 px en un viewport de 320 (`docs/evidencia/rutas-200-previa.txt:131`). La segunda: la grilla de la confirmación de postulación se ensanchaba más que la pantalla y arrastraba el título y las migas (`docs/evidencia/rutas-200-previa.txt:261`). El ícono de «Cuenta» y la píldora de cada destino ya no pueden ser más anchos que su columna (`src/layout/AccountMenu.module.css:10` y `src/layout/MobileNav.module.css:81`), y la grilla de la confirmación usa `minmax(0, 1fr)` (`src/pages/postular/ConfirmApplication.module.css:7`). Corrida final: 86 de 86 tests, 0 combinaciones con problemas (`docs/evidencia/rutas-texto-200.txt:371` y `:422`).
- **Equipo y contactos.** Al medir de fondo esta pantalla con el texto al 200 % a 320 px, el título del contacto («Contacto de ‹usuario›») lleva un nombre de usuario que es una sola palabra larga, y empujaba la tarjeta 9 px fuera de la pantalla: terminaba en x = 329,1 px con un viewport de 320 (`docs/evidencia/rutas-200-equipo-previa.txt:271` y `:278`; el resumen de esa corrida, con 2 combinaciones con problemas, está en `:381`). Se arregló haciendo que el título se parta (`overflow-wrap: anywhere` en la regla `.titulo`, `src/pages/mis-proyectos/contacto/Contacto.module.css:17`). La corrida final queda en 0 combinaciones con problemas (`docs/evidencia/rutas-texto-200.txt:371`; Equipo en `:268` y `:272`).
- **Antes de esas corridas completas** se arreglaron, también con el 200 % real, la portada (desbordaba hasta 426 px en un viewport de 375), los botones fijos de la confirmación de postulación y del alta de proyecto (la barra inferior los tapaba a 375 px) y la fila de chips de Explorar (un chip enfocado quedaba fuera de la pantalla). Cada arreglo se midió antes y después, con corridas parciales que no se versionaron.
- **Texto normal entre 480 y 767 px.** Ese es el rango donde cambió el corte de los chips de filtro y no se midió con el texto normal: las corridas usan 320, 375, 768, 1280 y 1920 px.
- **Catálogo de componentes:** 63 entradas sin problemas en 5 anchos y en los dos temas (`docs/evidencia/catalogo.txt:29`, `:34` y `:40`).
- **No se midió de forma automática** que la acción principal se vea sin scroll a 360×640. Además, la página de proyecto tiene una excepción documentada: a 360×640 sin sesión, del primer «Postularme» se ven 31 de sus 48 px; con sesión queda debajo de la barra inferior ([docs/ux/decisiones-maqueta.md](ux/decisiones-maqueta.md), línea 111). Esa cifra sale de la revisión anterior y no se volvió a medir.

---

## 5. Accesibilidad

> Contraste, ARIA, teclado, textos y botones grandes en el celular. Regla: contraste AA; HTML semántico primero y ARIA solo donde no alcance; todo operable con teclado; controles de 44 × 44 px o más, con 48 como objetivo.

### Qué se hizo

- **Contraste AA en claro y en oscuro.** Por ejemplo, el botón de peligro en oscuro pasó a un rojo con 5,26:1 contra el texto, porque el anterior no llegaba a AA (`src/styles/tokens.css:69-72`). El tono informativo tiene su propio token azul, AA en los dos temas (`src/styles/tokens.css:64`).
- **Tamaños de toque como tokens:** `--toque-minimo` de 44 px y `--toque-objetivo` de 48 px (`src/styles/tokens.css:168-169`). Los botones los usan como ancho y alto mínimos (`src/components/Button/Button.module.css:19-20`).
- **HTML nativo primero.** La página declara el idioma (`index.html:2`) y los campos tienen su etiqueta enlazada, con `aria-describedby` para la ayuda y `aria-invalid` con error (`src/components/Field/Field.jsx:71-72` y `:87`). Para lo que cuesta hacer bien a mano (atrapar el foco en un diálogo, devolverlo, Esc, flechas en un menú) se usan solo tres primitivas de Radix UI sin estilos: diálogo, menú desplegable y popover.
- **Botón inactivo con `aria-disabled` y una nota asociada**, en lugar de `disabled`, para que siga en el orden de Tab y el lector de pantalla diga por qué no se puede.
- **El color nunca es la única señal:** los estados van en palabras y «Sin leer» se lee en texto (`src/components/MessageItem/MessageItem.jsx:81`).
- **Foco visible de 3 px** (`src/styles/tokens.css:150`) y «Saltar al contenido» como primer foco de cada página.
- **Interruptor de tema** como `role="switch"` con el nombre «Modo oscuro» (`src/tema/InterruptorDeTema.jsx:128-130`).
- Se respeta `prefers-reduced-motion` (`src/styles/tokens.css:293`).

### Por qué

El enunciado lo pide, y la Ley 26.653 de accesibilidad web, que cita el material de la cátedra, lo exige. Las reglas siguen criterios de WCAG 2.1: 1.4.3 (contraste mínimo, AA), 2.1.1 (todo operable con teclado), 2.4.3 y 2.4.7 (orden del foco y foco visible), 4.1.2 (nombre, función y valor de cada control) y 1.4.1 (el color no es la única señal). Los 44 × 44 px corresponden al criterio 2.5.5 (tamaño del objetivo), que es de nivel AAA, más exigente que lo obligatorio. En términos de Morville, es el factor «accesible».

### Evidencia

- **axe-core y tamaños** en las 430 combinaciones de rutas, al 100 % y al 200 %, más el catálogo: 0 problemas en la corrida final. Se contaron las violaciones serias y críticas de axe, que incluyen la regla de contraste; los resultados «a revisar» (como el contraste que axe no puede calcular sobre fondos con transparencia o degradados) no se revisaron. Sobre la primera corrida con fallas, ver la sección 4.
- **Recorrido con teclado**, con teclas reales. Los cuatro flujos se completaron con teclado, sin confirmar nada (a 1280 px; la navegación general también a 375 px): sin sesión hasta Ingresar; la persona colaboradora hasta el botón final de postularse; el colectivo por el alta de proyecto, perfiles, avance, edición y mensajes; y la navegación general. El diálogo de retirar una postulación enfoca la opción segura, atrapa el foco, se cierra con Esc y devuelve el foco al botón que lo abrió. El recorrido encontró problemas que se corrigieron:
  - Al entrar a una página de proyecto desde una tarjeta, el foco caía en `<body>`, porque el título de carga se reemplazaba por el título real. Antes del arreglo fallaban 3 de 3 casos en un spec descartable de Cypress, no versionado; después pasan 3 de 3, también con el texto al 200 %. Lo prueban los tests `src/pages/proyecto/ProjectView.test.jsx:477` y `:490`.
  - «Reintentar» de Explorar perdía el foco (ver la sección 3). Además, la segunda falla de Explorar no se anunciaba: ahora cada falla repetida se anuncia en una región `aria-live`.
  - Con el texto al 200 %, «Saltar al contenido» asomaba sobre la cabecera, porque se ocultaba con −100 px fijos. Ahora se desplaza un 100 % de su propio alto (`src/styles/tokens.css:180`, `src/layout/SkipLink.module.css:9`, test `src/layout/SkipLink.test.jsx:55`).
  - Con el texto al 200 % a 375 px, la barra inferior tapaba el botón principal de la confirmación de postulación y del alta de proyecto (ver la sección 4).
  - Y uno que sigue abierto: el campo de Enviar mensaje queda sin nombre accesible (ver «Lo que quedó sin cubrir»).
- **Una salvedad sobre el método.** Esa primera pasada simuló el 200 % cambiando el tamaño de letra de `<html>`, que no mueve los media queries. Los arreglos se verificaron después con el método real. Con ese método, uno de los hallazgos (la fila de chips de Buscar colaboradoras a 1280 px) no se reprodujo, y otro (la fila de chips de Explorar) se reprodujo solo en parte.
- **Tests de Vitest** de foco y teclado: `src/components/ConfirmDialog/ConfirmDialog.test.jsx:39`, `:82`, `:110` y `:122` (foco inicial en la opción segura, el foco vuelve al cerrar, tocar afuera no cierra, Tab queda atrapado); `src/layout/Layout.test.jsx:51` (el salto al contenido es el primer foco); `src/layout/SectionNav.test.jsx:72` (se recorre con Tab); `src/components/Button/Button.test.jsx:106`.
- **WAVE**, que es la herramienta que cita la cátedra: sin errores en la portada, Explorar (lista y mapa) y Administración (17/11/2026, revisión manual de Nico). El resto de las rutas no se pasó.
- **No se midió:** un lector de pantalla real. Que el lector anuncie el título nuevo al navegar se deduce de que el foco pasa a otro elemento, pero no se escuchó.

---

## 6. Consistencia en la UI

> Estilos, colores y tipografías homogéneos; componentes reutilizables. Regla: solo tokens, y cada pieza repetida es un componente del catálogo.

### Qué se hizo

- **Un solo archivo con valores sueltos:** `src/styles/tokens.css` (lo dice en la línea 2). Colores, escala tipográfica, espaciados, radios, sombras, duraciones y quiebres son tokens. La escala tipográfica tiene razón 1,125 sobre 17 px y cada paso tiene nombre.
- **Estilos por componente con CSS Modules**, siempre con los tokens: 91 archivos `*.module.css`.
- **Catálogo de componentes en `/catalogo`**, armado solo con los archivos `*.catalogo.jsx` que encuentra (`src/catalogo/entradas.js:39`). Tiene 63 entradas y existe solo en desarrollo (`src/rutas.jsx:135-139`). El CI verifica que el build de producción no lo lleve (`.github/workflows/ci.yml:27`).
- **Una sola forma para cada cosa:** un estilo de botón inactivo (borde punteado, `src/components/Button/Button.module.css:136`); el estado siempre como píldora de contorno; los rótulos de estado para el colectivo salen de una sola función, `rotuloDeColaboracion` (`src/lib/enums.js:318`); un solo cliente HTTP (`src/api/cliente.js`).
- **Con y sin sesión se navega igual**, con la misma barra y los mismos destinos.
- La plantilla de PR pide en «Pantalla lista» que la pantalla use solo tokens y componentes del catálogo (`.github/pull_request_template.md:18`).

### Por qué

Es la heurística 4 de Nielsen, consistencia y estándares: la misma acción se ve y se comporta igual en todas las pantallas, y un estado nunca se confunde con un botón. El registro de decisiones la cita para separar estados de botones y para la barra sin sesión ([docs/ux/decisiones-maqueta.md](ux/decisiones-maqueta.md), líneas 29 y 113). Los tokens y el catálogo son la forma de sostener esa consistencia entre tres personas que escriben pantallas: lo que no está en el catálogo no se inventa en una pantalla.

### Evidencia

- **Búsqueda en todo `src/`** (sin `tokens.css`, el archivo de fuentes y el catálogo): 0 colores sueltos en hexadecimal, `rgb()` o `hsl()` en los CSS.
- **Valores sueltos fuera de los tokens:** los que encontró esa búsqueda (pesos de letra en `CabeceraDeGestion.module.css`, `ChooseRolePage.module.css`, `Registro.module.css` y `MiCuenta.module.css`, un borde de 1 px en `PerfilesYBusquedas.module.css` y la columna de 14rem de `NewProject.module.css`) pasaron a tokens (`--peso-*`, `--borde-fino`, `--opcion-col-min`). Queda uno sin token exacto: `max-width: 20rem` en `src/pages/mis-proyectos/postulaciones/Postulaciones.module.css:99`.
- El chequeo del catálogo (63 entradas, 5 anchos, 2 temas) pasa 3 de 3 (`docs/evidencia/catalogo.txt:40`).
- **No se comprueba de forma automática** que no haya valores sueltos: no hay una regla de lint para eso, y la búsqueda se hizo a mano.

---

## Lo que quedó sin cubrir

**No medido:**

- **WAVE** en el resto de las rutas: solo se pasó por la portada, Explorar (lista y mapa) y Administración, sin errores.
- **Lector de pantalla** (VoiceOver u otro): no se probó. Solo se revisaron el árbol de accesibilidad y los atributos.
- **Safari y Firefox**: no se probó en Safari, y Firefox no estaba instalado. Todo lo medido corrió en Electron (Chromium), que Cypress ya marca como obsoleto.
- **Prueba con personas**: el equipo decidió no hacerla. No hay evidencia de que los textos guíen cada paso más allá de la revisión propia.
- **Pantallas en construcción**: solo la administración (`/admin`), que queda fuera del alcance de esta entrega. El chequeo automático la recorre y pasa, pero no tiene contenido que justificar.
- **Interacciones que escriben** (enviar, confirmar, avisos de éxito, errores de validación): no se ejecutaron en el navegador, para no alterar los datos de demo. Están cubiertas por los tests de integración con MSW.
- **La acción principal a 360×640** y la **profundidad de navegación** no tienen medición automática.

**Abierto en otras pantallas** (detectado en este cierre):

- **Enviar mensaje a una colaboradora** (corregido después: el campo usa un `id` propio y el resumen de errores enlaza con él). Antes, el campo del mensaje usaba el mismo `id` que el contenido principal de la página: `id="contenido"` en `src/pages/colaboradoras/mensaje/SendMessage.jsx:412` y en el `<main>` que arma `src/layout/Layout.jsx:98` (la constante `idContenido`) y `:109` (el `<Contenido>` que la recibe). Por eso el campo quedaba sin nombre accesible. Con el método anterior (agrandar la fuente en `<html>`) también se vio que la grilla de dos columnas no colapsaba, pero eso no se reproduce con el 200 % real: las dos corridas dan esa ruta sin problemas en los 5 anchos.
- **Valores fuera de los tokens** en `CabeceraDeGestion.module.css` y `NewProject.module.css`: corregidos después (ver la sección 6).
- **Sugerencias menores:** con el texto al 200 %, algunos rótulos se parten a mitad de palabra en la barra inferior, en los pasos del alta y en las migas. En la página de proyecto en escritorio, elegir un ancla del índice no mueve el foco a la sección.
