# DECISIONES — Código a Voluntad, maquetas

Estado al 14/11/2026. Este documento tiene dos partes:

- **Parte I · Huerta, iteración 2 (vigente).** Lo que vale hoy: la dirección elegida, `a2-huerta/`, cerrada en la rama `iter2/cierre` con ocho pantallas.
- **Parte II · Registro de las rondas 1 y 2.** Cómo se llegó hasta acá: las tres direcciones de la ronda 1 y los tres conceptos de la ronda 2. Se conserva como memoria y como referencia de las direcciones archivadas, que no se actualizaron.

El detalle de cada decisión de la iteración 2 (alternativas, motivo y costo) está en el registro del repo del front, `docs/ux/decisiones-maqueta.md` (filas 1 a 25), y las decisiones de la ronda del 14/11 (D1 a D30), en `docs/backlog-nico.md`, sección 2. Acá va el resumen y dónde se ve cada una, sin repetirlas enteras. Los textos y datos vigentes están en `CONTENIDO.md` y cómo abrir cada pantalla, en `README.md`.

# Parte I · Huerta, iteración 2 (vigente)

## I.1 Brief vigente

| Punto | Valor |
|---|---|
| Qué es | La maqueta navegable de la plataforma que vincula colectivos y organizaciones sociales que necesitan software con personas que colaboran (TP de Desarrollo de Software, UTN FRBA, grupo 7). Es la referencia visual y de comportamiento para el front en React |
| Dirección | A2 Huerta, derivada de A comunitaria y cálida. Las otras cinco quedan archivadas |
| Alcance | Ocho pantallas: landing, explorar, proyecto, mi actividad, gestionar proyecto, ingresar, crear cuenta y postularme. Las tres últimas son nuevas (N-006 a N-008) |
| Destino | React (D1). Las decisiones estéticas se exploran antes con un boceto recortado a lo que se discute; la maqueta no se vuelve a ampliar salvo para eso |
| Stack | HTML y CSS estático, `a2-huerta/huerta.js` para lo propio y `shared/app.js` compartido. Sin build, rutas relativas, fuentes autoalojadas |
| Contexto de uso | Celular y escritorio; la API real corre en Render y tarda cerca de un minuto en arrancar en frío |
| Datos | De ejemplo y marcados como tales (`CONTENIDO.md`) |
| Voz | Neutra en toda la interfaz, con voseo cuando se le habla a la persona y una única excepción de marca en la portada: «los que saben de software» (D22) |

## I.2 Qué se hizo en la iteración 2

| Ítem | Qué | Commit principal |
|---|---|---|
| N-001 | Base técnica sin cambio visual (comprobada con 272 capturas idénticas: 17 estados, 4 anchos y 4 combinaciones de tema): tokens de color con `light-dark()`, estilos en línea pasados a clases, escala tipográfica, valores sueltos a tokens. Fuentes autoalojadas. Chips de filtros con URL, menú móvil, avisos simples, confirmación al rechazar y postulación anónima | `f700d63` |
| N-002 a N-004 | Tres bocetos A/B en `a2-huerta/bocetos/`, con capturas en claro y oscuro: navegación móvil con sesión, página de proyecto, y color de «Aceptar» más barras de avance y cupo | `2bc2be9`, `69da393`, `fc013ea` |
| N-005 | Las decisiones de la ronda 2 aplicadas a landing, explorar, mi actividad y gestionar proyecto | `f3a3106` |
| N-006 | Ingresar y crear cuenta, con elección de rol y Stepper | `8242745`, `9f4dc6b` |
| N-007 | Página de proyecto completa con perfiles, equipo y avance | `a15895f`, `e96e7fa` |
| N-008 | Postularme en una sola pantalla | `1f1926f` |
| Revisión de UX (14/11) | Correcciones a las pantallas nuevas tras la revisión: un solo componente Banner (`8c54a79`), postularme con cupo completo sin envío (`4dc10ba`) y con las sugerencias aceptadas (`9524d95`), proyecto con un solo nombre de búsqueda y fechas largas (`09b1c81`), qué contacto se comparte al aceptar según la API (`e2c823f`), crear cuenta sin prometer avisos externos (`208eea9`), ingresar con un solo enlace a crear cuenta y el error con foco (`1868aa3`), la barra del colectivo sin «Mensajes» (`f01eadb`), títulos de pestaña con una convención (`dfb9829`) y «Búsqueda abierta/cerrada» como único nombre del estado (`6019d3f`) | `8c54a79` a `6019d3f` |
| Vuelta 2 de la revisión (14/11) | Reintento de postularme desde el botón principal (`7d2bed1`); «Ver los otros perfiles» a `proyecto.html#perfiles` (`8cb8a55`); «Cuenta» de la barra del colectivo a `gestionar-proyecto.html#cuenta` en postularme (`f4c7bf0`); contacto solo para el colectivo al aceptar, también en Mi actividad y la portada (`af8108c`) | `7d2bed1` a `af8108c` |
| Cierre | Los parciales de las pantallas nuevas se integraron en `estilos.css` y `huerta.js` (`82720a6`); los bocetos enlazan una copia congelada de los estilos de la ronda 2, `a2-huerta/bocetos/estilos-ronda-2.css`, para que no cambien al evolucionar la maqueta (`6ef4f19`) |

## I.3 Decisiones vigentes

Las filas del registro son las de `docs/ux/decisiones-maqueta.md`; las D, las de `docs/backlog-nico.md`.

| Tema | Decisión vigente | Registro / D | Dónde se ve |
|---|---|---|---|
| Fuentes | Bricolage Grotesque y Figtree autoalojadas (woff2, solo latin y latin-ext, 135 KB). Sin Google Fonts | fila 1 | `a2-huerta/fuentes/` |
| Tokens y escala | Un solo juego de tokens de color con `light-dark()`. Escala 1,125 sobre 17 px (13, 15, 17, 19, 21, 24 y 27 px) con nombre. Placeholder en el color del texto secundario | filas 4, 14 | `a2-huerta/estilos.css` |
| Botón de peligro en oscuro | Rojo profundo `#C43A30` con texto blanco (5,26:1) | fila 3 | gestionar proyecto, mi actividad |
| Estados y botones | El estado es una píldora con contorno y sin relleno; «Aceptar», verde lleno; «Rechazar», contorno neutro; «Ver proyecto», contorno verde | fila 5 | todas |
| Color de «Aceptar» | Verde primario; no se crea un token de acción positiva | fila 24, D15 | gestionar proyecto |
| Avance y cupo | `AvanceProyecto` es una barra continua; `CupoPerfil`, una barra de segmentos con un segmento por lugar. Las dos con el valor en texto | fila 25, D15 | explorar, proyecto, gestionar proyecto |
| Navegación móvil | Sin sesión, cabecera de una línea con menú. Con sesión, barra inferior fija con los destinos del rol y «Cuenta»; la de la persona que colabora lleva Explorar, Mi actividad, Mensajes (con contador en número y nombre accesible, 2 en las dos pantallas) y Cuenta; la del colectivo, Mis proyectos, Personas y Cuenta, **sin «Mensajes» hasta que exista el endpoint de enviados**. Aplicado el 14/11 (`f01eadb`) | fila 22, D13 (ajustada el 14/11) | persona que colabora: mi actividad, postularme. Colectivo: gestionar proyecto y la vista de colectivo de postularme |
| Página de proyecto | Una sola ruta. En escritorio, una página con índice de anclas; en el celular, pestañas (enlaces con `aria-current`) que muestran una sección por vez, con el hash en la URL | fila 23, D14 (reemplaza la fila 6 en lo de «una ruta por sección») | proyecto |
| Explorar | En el celular, buscador y chips de filtro que se aplican solos y quedan en la URL, con hoja inferior y «Listo» para las opciones de un chip; en escritorio, desplegable debajo del chip. «Limpiar filtros» solo con algún filtro activo. La bajada y la ayuda de los filtros se ocultan en el celular | filas 2, 7 a 11 | explorar |
| Filtro por provincia | Oculto (fuera del DOM) hasta que exista en el backend; se le pidió a Bruno (X-05) | D11 | explorar, landing |
| Postulación anónima | Opcional: la persona elige con una casilla. La tarjeta muestra el nombre con enlace al perfil público o «Postulación anónima N»; el contacto, siempre recién al aceptar. Anónima solo hacia el público: el colectivo dueño ve nombre y contacto al aceptar, y la página pública dice «Persona anónima» | D5, D6, D7 (reemplazan las filas 13 y 18) | postularme, gestionar proyecto, proyecto, mi actividad |
| Orden de las postulaciones | Pendientes arriba; el número sigue el orden de llegada y solo rotula a las anónimas | fila 17 | gestionar proyecto |
| Postularse | Una pantalla de confirmación sin pasos: resumen del perfil, qué se comparte y cuándo, casilla de anónima y botón «Postularme a ‹perfil›». Un conflicto por cada caso del backend. Con el cupo completo no se ofrece el envío: se ve el motivo y el enlace a los otros perfiles, como en la página de proyecto. Ese «cupo completo» al postularse es una regla del front (N-203): el backend revisa el cupo recién al aceptar | D8, N-203 (`4dc10ba`) | postularme |
| Sesión vencida | Aviso, ingreso y regreso a la ruta de origen; si no hay origen, no se promete ningún regreso. React tiene que validar `?volver=` también por rol (la maqueta solo acepta páginas propias, sin distinguir colaboradora de colectivo) | D9 | ingresar |
| Registro | Elección de rol y después un Stepper de hasta tres pasos con resumen y «Editar» por bloque. El aviso por los medios de contacto es una preferencia de la cuenta, sin prometer que se envíe nada por fuera de la plataforma. Con dos o más errores, el foco va al resumen de errores | D20 (`208eea9`) | crear cuenta |
| Confirmaciones | Diálogo antes de rechazar, dar de baja y eliminar; finalizar también lleva diálogo. «Aceptar» es directo (fila 12). «Retirar» también es directo: en el backend deja la postulación en CANCELADA, que no cuenta como baja y no impide volver a postularse (`colaboracion.service.js`; solo un rechazo o una baja lo impiden), así que no hace falta diálogo | fila 12 | gestionar proyecto, mi actividad |
| Avisos breves | Aviso breve de 6 s tras aceptar, rechazar o retirar, con botón de cerrar y Esc. Se pausa con el puntero o el foco y no roba el foco | fila 19 | mi actividad, gestionar proyecto |
| Banner | Un solo componente para los avisos y errores de todas las pantallas: `.banner` es el aviso y `.banner--error`, el error; el título dice el estado en palabras y el error lleva «✕» | revisión de UX (`8c54a79`) | todas las que muestran avisos |
| Nombre del estado | «Búsqueda abierta» y «Búsqueda cerrada» son el único nombre del estado de un proyecto en todo el sitio (antes también se decía «Convocatoria») | revisión de UX (`6019d3f`, `09b1c81`) | landing, explorar, proyecto, gestionar proyecto |
| Contacto al aceptar | La API guarda medios de contacto solo de la persona que colabora: al aceptar se habilita el acceso del colectivo a ese contacto. Postularme, proyecto, mi actividad y la portada dicen eso y no prometen «contactos del equipo» a quien se postula | revisión de UX (`e2c823f`, `af8108c`) | postularme, proyecto, mi actividad, landing |
| Títulos de pestaña | «‹Pantalla› · Código a Voluntad» en las ocho pantallas; la página de proyecto lleva el nombre del proyecto | revisión de UX (`dfb9829`) | todas |
| Cupo lleno | «Aceptar» con `aria-disabled` y una nota asociada (no `disabled`): sigue alcanzable con Tab y el lector explica por qué no se puede | fila 20 | gestionar proyecto |
| Portada | Tono «la red»: «Una red que junta causas con quienes saben programar», con «Sumarme para colaborar» y «Sumar mi colectivo». Dos cifras derivadas de los listados, con «al día de hoy» | fila 15, D22, D23 | landing |
| Rótulos menores | `aria-label` de la navegación de Mi actividad: «Cuenta para colaborar». Descripciones meta reescritas | fila 21 | mi actividad |
| Modo oscuro | Sigue al sistema. En la maqueta hay un botón de tema recordado en `localStorage`; en React, un selector claro / oscuro / sistema (D16) | D16 | todas |
| Inicio de cada rol | Se llega a la sección con pendientes: Mi actividad (persona que colabora) o Mis proyectos (colectivo) | D28 | ingresar |
| Bandeja | Lista que se expande en el lugar; al abrir un mensaje se marca como leído, o con «Marcar como leído». Volver a marcarlo como no leído (D29) queda como pendiente de React: la maqueta no lo tiene | D29 | mi actividad |

## I.4 Lo que se retiró

Estos textos y comportamientos estaban en la maqueta y salieron. No hay que volver a escribirlos en ningún material.

| Retirado | Por qué | Hoy |
|---|---|---|
| El aviso con acción de revertir al retirar, aceptar o rechazar | El backend no deshace: la acción promete algo que la aplicación no puede cumplir (filas 12 y 19) | «Aceptar» es directo; «Rechazar» pide confirmación antes y avisa que no se puede deshacer; el aviso breve no tiene acción de revertir |
| «Se les avisa» y «Se le avisa al cerrar este aviso» | Promesa de más (fila 16, credibilidad) | «La persona lo ve en su actividad» |
| «Historial», como lugar donde queda un proyecto finalizado | Promesa sin pantalla (fila 16) | «El proyecto queda como finalizado, con sus logros a la vista» |
| «Te avisamos antes que a nadie», en el mensaje de un colectivo | Promesa de más (fila 16) | «Por ahora el lugar de front-end está cubierto» |
| La postulación siempre anónima hasta aceptar | Revertido: en el backend es opcional (D5, D6) | Casilla opcional al postularse |
| El «checkout» de 2 pasos para postularse | Una pantalla alcanza (D8) | `postularme.html` |
| Cifras inventadas de la landing (proyectos activos, colaboradoras, colectivos y logros cumplidos) | Eran de ejemplo y no salen de ningún dato (D23) | Dos cifras derivadas de los listados, con «al día de hoy» |
| Ingresar y Crear cuenta como enlaces directos al área con sesión | Ahora son pantallas con estados | `ingresar.html` y `crear-cuenta.html` |
| La cuenta sin destino propio en la navegación (pendiente de la ronda 2: «definir menú de cuenta») | Se resolvió la navegación del rol (N-002) | «Cuenta» en la barra inferior con sesión en el celular; cabecera en escritorio |
| Google Fonts | Dependencia externa y envío de la IP a terceros | Fuentes autoalojadas |
| «Convocatoria» como nombre del estado de un proyecto | Había dos nombres para lo mismo (revisión de UX) | «Búsqueda abierta» y «Búsqueda cerrada» |
| «Contactos del colectivo» y «contactos del equipo» como promesa al postularse | La API no tiene contactos del colectivo ni endpoint de contactos del equipo (`e2c823f`) | «Si te aceptan, el colectivo ve tu contacto» |
| «Podés postularte igual» con el cupo completo | Sin lugar libre no hay envío posible; ahora se ve el motivo (N-203) | «Este perfil tiene el cupo completo», con enlace a los otros perfiles |
| «Avisarme también por mis medios de contacto cuando me escriban» | Prometía un envío que la plataforma no hace (`208eea9`) | «Prefiero que los avisos también lleguen a mis medios de contacto», como preferencia de la cuenta |

Las direcciones archivadas (a, a1, a3, b y c) siguen mostrando el aviso con acción de revertir y los textos de las rondas 1 y 2, porque no se actualizaron. Huerta es la única que vale.

## I.5 Qué se comprobó y qué no

- **Base técnica (N-001):** 272 capturas idénticas antes y después (17 estados, 4 anchos y 4 combinaciones de tema).
- **Contraste:** el botón de peligro en oscuro, 5,26:1 con el texto y 3:1 contra la superficie; las paletas de Huerta se midieron en la ronda 2 (Parte II, §12 y §13) y no cambiaron, salvo ese botón y el placeholder.
- **Bocetos:** cada uno tiene capturas en claro y oscuro en su carpeta `capturas/`; la elección la hizo Nico viéndolas.
- **Las mediciones de la Parte II** (`check-web`, interacciones, control de regresión) son de las rondas 1 y 2, anteriores a las pantallas nuevas. En este repo no hay registro de una corrida de esos chequeos sobre ingresar, crear cuenta, postularme ni la página de proyecto completa.
- **Sin evidencia:** lector de pantalla real, recorrido completo solo con teclado en las pantallas nuevas, Safari y Firefox, «Reducir movimiento» real del sistema, zoom 200 %, rendimiento (Lighthouse y CWV) y comprensión con personas de los dos lados.

## I.6 Pendientes vigentes

| Pendiente | Responsable |
|---|---|
| Finalizar un proyecto: el backend debe cerrar las postulaciones pendientes en cascada (D10, X-07). Falta que Tomás lo confirme; el texto «se cierran sin aceptar» se mantiene hasta entonces | Tomás |
| Validar con el grupo las decisiones D5, D6, D8, D22 y D25, que cambian lo acordado en la review | Nico / grupo 7 |
| Filtro por provincia en `GET /proyectos` (X-05): el chip y el campo de provincia vuelven cuando exista | Bruno |
| Decir «búsqueda» donde `gestionar-proyecto.html` todavía dice «convocatoria»: el texto de Finalizar (línea 253), el aviso tras finalizar (línea 278) y el diálogo (línea 283). Es un resto del nombre anterior; el estado ya se llama «Búsqueda abierta/cerrada» | Nico (maqueta) |
| Endpoint de mensajes enviados: cuando exista, «Mensajes» vuelve a la barra del colectivo, con contador (hoy la barra lleva Mis proyectos, Personas y Cuenta) | Nico (backend nuevo) |
| Volver a marcar un mensaje como no leído (D29): la bandeja de la maqueta solo marca como leído; la acción inversa se hace en React | Nico, en React |
| Lo escrito en un formulario al vencer la sesión se conserva en `sessionStorage` (D9): en la maqueta los campos quedan en la página pero no se guardan; se resuelve en React | Nico |
| Pantallas que la maqueta no desarrolla: Mis colaboraciones, Perfiles y búsquedas, Equipo y contactos (con la baja y su confirmación), Cuenta, perfil público de una persona, y Personas y Mensajes del colectivo | Nico, en React |
| Comparador `index.html`: no lista ingresar, crear cuenta, postularme ni los bocetos | Nico |
| Mapa (U7): queda para React con Leaflet y un marcador por provincia (D24). Los contadores derivados del dato (U6) se resuelven con el estado del servidor | Nico, en React |
| Qué ve el colectivo de una postulación anónima (I-1): la ruta `GET /proyectos/:id/postulaciones` dice que las anónimas no muestran a la colaboradora, pero la maqueta muestra habilidades y una cita (y la postulación no tiene mensaje propio). Confirmar con Tomás (X-08) | Tomás |
| «Eliminar proyecto» no tiene endpoint (I-4): `/proyectos/:id` solo admite GET y PATCH | Tomás / Nico (backend) |
| Los logros son porcentuales en la API (`porcentajeConcrecion`, 0-100) y binarios en la maqueta (I-5): fijar la regla de mapeo antes de N-203 | Tomás / Nico |
| Contenido real: cifras, colectivos y textos | Grupo 7 |
| Probar lo que figura «sin evidencia» en I.5 | Auditoría / pruebas con usuarias |

---

# Parte II · Registro de las rondas 1 y 2

Lo que sigue es el registro de las dos primeras rondas, tal como se decidió y se midió entonces. Habla de las seis direcciones y, donde dice «A», «B», «C», «A1», «A2» o «A3», de sus versiones de esa fecha: Huerta cambió en la iteración 2 (Parte I), y ahí manda la Parte I. Los pendientes de los §7 y §15 son los de entonces; los vigentes están en I.6.

Las rutas de `.checks/`, `checks/`, `interacciones/`, `registro.md`, `knowledge/` y `arranque.md` que aparecen en esta parte son del repo de revisión (`ux-ui-reviewer`), no de este repo.

## Ronda 1 (2026-11-09): tres direcciones para cuatro pantallas

Maquetas navegables de tres direcciones visuales para cuatro pantallas. Entonces nada estaba aprobado; se eligió **A**. El trabajo no se auditó a sí mismo.

## 1. Brief

| Punto | Valor | Estado |
|---|---|---|
| Producto | Plataforma que vincula colectivos y organizaciones sociales que necesitan software con colaboradoras del ámbito del desarrollo (TP de Desarrollo de Software, UTN FRBA, grupo 7) | confirmado (pedido) |
| Usuarias | Colaboradora (persona que aporta tiempo y oficio) y organización (persona que administra un colectivo). Público general sin cuenta en la parte pública | confirmado |
| Tareas principales | Encontrar un proyecto con cupo libre y postularse; seguir el estado de las postulaciones; como organización, responder postulaciones respetando el cupo y registrar avance | confirmado |
| Alcance | 4 pantallas × 3 direcciones: landing, Explorar, Mi actividad, Gestionar proyecto. Equipo y Perfiles, solo como pestañas | confirmado |
| Reglas de negocio | Contactos tras la aceptación; bajas con confirmación; aceptar respeta el cupo por perfil; convocatoria abierta/cerrada | confirmado (mapa de sitio) |
| Contexto de uso | Celular y escritorio; la API real corre en Render y tarda ~1 min en arrancar en frío | confirmado (agregado del encargo) |
| Identidad | Libre por dirección; tres sistemas claramente distintos; claro principal y oscuro preparado | confirmado |
| Stack | HTML/CSS estático + JS mínimo compartido; publicable como sitio estático con rutas relativas | confirmado |
| Éxito | Poder comparar sistemas completos (no portadas) y elegir una dirección para la entrega 3 | inferido |
| Datos | Ejemplo, argentinos y verosímiles; colectivos y personas inventados, localidades reales | confirmado; detalle en `CONTENIDO.md` |

No se hizo ronda de preguntas: el pedido respondía todos los puntos del brief. Fuente del mapa de sitio: `docs/ux/mapa-sitio-entrega-3.jpg` del repo del TP.

## 2. Decisiones y motivo

| Decisión | Motivo | Respaldo |
|---|---|---|
| HTML/CSS plano, sin framework ni build | Contenido estático, comparación visual, publicación sin cambios | `frontend-web-arquitectura` (menos JS, menos superficie de fallo) |
| Un solo `shared/app.js` para las tres direcciones | La comparación es de sistema visual; el comportamiento es idéntico y se prueba una vez | criterio propio |
| Contenido único (`CONTENIDO.md`) para las tres | Que la diferencia sea de sistema, no de texto | criterio propio |
| Tokens semánticos por dirección en `:root` + oscuro por `prefers-color-scheme` y `data-theme` | Pedido; un solo lugar para color, tipo, espacio y movimiento | `sistemas-de-diseno`, `accesibilidad-wcag` |
| Cifras de impacto como **de ejemplo** y fijas | No inventar métricas; sin contadores animados (pedido) | regla del constructor |
| Franja «Maqueta con datos de ejemplo» en todas las pantallas | Que nadie lea los datos como reales | regla del constructor |
| Retirar postulación **sin modal**, con aviso de 6 s (pausa con hover/foco). En esta ronda el aviso traía una acción para revertir; Huerta la retiró (Parte I, I.4) | Acción liviana: sin modal y con aviso no bloqueante | `heuristicas-usabilidad` (control y libertad), `patrones-navegacion-interaccion` (modal o no bloqueante) |
| Finalizar y eliminar proyecto **con diálogo** que explica consecuencias; Finalizar queda deshabilitado tras confirmar | Irreversibles o con efecto sobre terceros | `estados-y-feedback`, `arranque.md` §5 |
| Aceptar y rechazar directos; aceptar mueve la tarjeta a «En el equipo» y habilita el contacto | Regla «contactos tras la aceptación»; rechazo no es una baja | mapa de sitio |
| «Aceptar» deshabilitado + nota visible enlazada con `aria-describedby` cuando el cupo está lleno | Explicar por qué no se puede y qué hacer (ampliar cupo o desasociar) | `estados-y-feedback`, `accesibilidad-wcag` |
| Carga de Explorar con esqueletos y «Estamos despertando el servidor…» (`?cargando=1`) | Arranque en frío de Render (~1 min): una espera muda se siente rota | `rendimiento-percibido`, `estados-y-feedback` |
| Vacío de Explorar con salida «Limpiar filtros» (`?q=ushuaia`) | Estado vacío con camino de vuelta | `estados-y-feedback` |
| Mapa = SVG inline aproximado de Argentina (incluye Malvinas) + lista accesible numerada al lado | Sin servicios externos; el SVG es `role=img` y la información está en la lista | `accesibilidad-wcag` |
| Ítems de la lista del mapa enfocables: foco resalta el marcador, Enter lleva a la tarjeta en la vista lista | El resaltado tarjeta↔marcador tenía que funcionar también con teclado | criterio propio |
| Localidad se filtra con el campo de texto (no hay select dependiente) | Simplicidad de la maqueta; la ayuda del campo lo dice | inferido, a decidir |
| Mi perfil, Mi organización y Buscar colaboradoras como texto «próximamente» (ocultos en móvil en B y C, como en A) | Fuera de alcance; no hay enlaces rotos | inferido |
| Ingresar / Crear cuenta llevan directo al área con sesión de ejemplo (en Huerta ya son pantallas: Parte I) | No hay pantallas de autenticación en el alcance de esta ronda; se aclara en la página | inferido |
| «Marcar como leído»: abrir el mensaje lo marca; A y B además tienen botón fuera del `details`; C no (lo descartó porque quedaba dentro) | Cumple «marcar leído cambia su estado» en las tres | ver pendientes |

## 3. Direcciones

- **A. Comunitaria y cálida** — «el cartel del centro barrial». Crema #FBF4E8, ladrillo #B5462A (acción), verde monte #2F6B3A, maíz #F2B33D, texto tierra #2B1D14. Baloo 2 + Nunito (17 px). Tarjetas papel con borde 2 px y sombra plana desplazada, radios grandes, ilustración SVG de barrio, cifras como sellos (estáticos). Explorar con panel lateral (en móvil «Más filtros» en `details`); Gestionar en tres columnas por perfil.
- **B. Técnica y sobria** — «una herramienta de trabajo». Neutros fríos #F5F6F8 / #FFFFFF / #121722, un solo acento violeta #5A32E0 (no compite con el verde de «abierta/aceptada»). IBM Plex Sans + JetBrains Mono en ids, cupos, fechas y migas. Bordes de 1 px, radios 4–6 px. Hero como «command bar», cifras en grilla de stats, Explorar como lista de repos con chips, Gestionar con ficha lateral y paneles por perfil con barra de cupo.
- **C. Editorial y militante** — «la tapa de un afiche». Papel #F4EFE4, tinta #141414, bermellón #C8321E, azul #1F3FA8, amarillo #F2C230; colores planos, cero sombras. Anton en mayúsculas para titulares y cifras + Archivo para texto. Titular gigante, buscador como franja bermellón, roles en dos columnas enfrentadas, Explorar como sumario de fanzine numerado, Mi actividad en columnas de diario con sellos, Gestionar con bloques por perfil 01–03.

## 4. Mediciones (todas reales, 2026-11-09)

Medido **por HTTP** (`python3 -m http.server`), no por `file://`: bajo `file://` la herramienta reporta UX-D2 falsos (CORS al pedir `estilos.css`). Publicado como sitio, esto no aplica.

`check-web` a 400, 768 y 1280 px (corrida final, `.checks/final/`):

| Pantalla | A | B | C |
|---|---|---|---|
| landing | PASS, 0 avisos | PASS, 3 avisos UX-D5 (texto sobre la cuadrícula de 1 px del fondo del hero; revisado a ojo, se lee) | PASS, 0 avisos |
| explorar | PASS, 0 | PASS, 0 | PASS, 0 |
| mi-actividad | PASS, 0 | PASS, 0 | PASS, 0 |
| gestionar-proyecto | PASS, 0 | PASS, 0 | PASS, 0 |
| index (comparador) | PASS, 0 | | |

Estados y oscuro (medidos por cada constructor de dirección, con `check-web` o Playwright + axe): `?cargando=1`, `?q=ushuaia`, vista de mapa, pestañas de mensajes y avance, y las 4 páginas en oscuro a 400 y 1280: sin errores en las tres direcciones (B: los mismos 2–3 avisos de degradé en la landing).

Interacciones (`.checks/interacciones/interacciones.json`, Playwright, 3 direcciones × 400 y 1280): **144/144 OK**. Cubre: vacío, carga, 8 tarjetas, vista mapa, hover y foco de ítem resaltan el marcador, Enter lleva a la tarjeta, mapa sin scroll horizontal; retirar → retirada, con su aviso; marcar leído baja el contador; Front-end con «Aceptar» deshabilitado y `aria-describedby` a la nota; aceptar en Back-end mueve a «En el equipo», cupo «2 de 2» y deshabilita el otro «Aceptar»; rechazar cambia el estado; logro vacío marca error, cargar suma al total, marcar cumplido suma; finalizar con diálogo cambia el estado y deshabilita el botón; sin errores de JS ni de consola.

## 5. Rúbrica (juicio del constructor, a validar por la auditoría)

| Criterio | A | B | C | Evidencia / nota |
|---|---|---|---|---|
| UX-A1 Comprensión | pasa | pasa | parcial | Captura móvil inicial (400 px): A y B muestran qué es y el buscador; en C el titular afiche empuja el buscador bajo el pliegue |
| UX-A2 Jerarquía | pasa | pasa | parcial | C: el titular domina por diseño; validar con personas |
| UX-A3 Flujo | parcial | parcial | parcial | Recorridos de maqueta completos; no hay detalle de proyecto ni autenticación (fuera de alcance) |
| UX-A4 Contenido | pasa | pasa | pasa | Datos de ejemplo marcados; contactos con dominios `.ejemplo` / `ejemplo.org` |
| UX-A5 Accesibilidad | parcial | parcial | parcial | axe y checks sin errores, pestañas y diálogos con teclado; **sin** lector de pantalla real ni recorrido completo solo con teclado |
| UX-A6 Adaptación | pasa | pasa | pasa | 400/768/1280 sin desborde; zoom 200 % sin evidencia |
| UX-A7 Sistema visual | pasa | pasa | pasa | Tokens únicos por dirección, consistentes entre las 4 pantallas |
| UX-A8 Identidad | sin evidencia | sin evidencia | sin evidencia | No hay identidad del proyecto contra la cual juzgar: es lo que se va a elegir |
| UX-A9 Respuesta | pasa | pasa | pasa | Carga, vacío, toast, cupo lleno, error de formulario, confirmaciones |
| UX-A10 Acción principal | pasa | pasa | parcial | C repite botones bermellón en la tapa (Cómo participar + Buscar) |
| UX-A11 Rendimiento percibido | sin evidencia | sin evidencia | sin evidencia | Sin Lighthouse; fuentes de Google sin medir |

## 6. Ganchos de movimiento (usados en §8)

`shared/app.js` pone los ganchos; la coreografía vive en el CSS de cada dirección (§8). Quita `.is-entering` / `.is-leaving` después de `var(--motion-duracion-media)` (+ escalón); con los tokens en 0 ms (reduced motion) todo es síncrono.

**Comunes a todas las páginas y direcciones**
- Tokens en cada `estilos.css`: `--motion-duracion-corta`, `--motion-duracion-media`, `--motion-curva` (0ms / linear) y bloque `@media (prefers-reduced-motion: reduce)` preparado (los fuerza a 0ms).
- Clases transitorias `.is-entering`, `.is-leaving` (sin reglas todavía).
- `[data-theme-toggle][aria-pressed]`, `html[data-theme]`, `#anuncio` (status, solo lector).
- Paneles de pestañas `[role=tabpanel]` reciben `.is-entering` al activarse.

**Landing**: cifras fijas (A `.cifra`, B `dl.stats`, C grilla de cifras); buscador `form[role=search]` / `.cmd` / `.buscador`. Sin estados dinámicos.

**Explorar**
- `[data-card]` con `data-pin`, `data-provincia`, `data-abierta`, `data-perfiles`; `.is-entering` al reaparecer tras filtrar; `hidden` al filtrarse.
- `.is-highlight` en `[data-card]`, en `li[data-pin]` de la lista del mapa y en `.mapa-pin[data-pin]` (SVG).
- `[data-view-btn][aria-pressed]`, `[data-view-panel="lista|mapa"]` (`.is-entering` al mostrarse), `body[data-vista="lista|mapa"]`.
- `[data-loading]` (esqueletos: A/B `.esqueleto`), `[data-results][aria-busy]`, `body[data-estado="cargando"]`, `[data-empty]`, `[data-result-count]`.

**Mi actividad**
- Ítem de postulación `[data-item][data-estado="pendiente|aceptada|rechazada|retirada"]` (A `article.postulacion`, B `.fila`, C `.nota`) con `[data-status-label]`, `[data-retirar]`; `.is-entering` al cambiar de estado.
- Toast: `.toast-zona > .toast[data-estado="visible|cerrado"]` con `.is-entering` al aparecer y `.is-leaving` antes de quitarse del DOM; `.toast__texto`, `.toast__accion`.
- Mensajes `[data-mensaje][data-unread="true|false"][data-estado="leido|no-leido"]` (A `article.mensaje`, B `li`, C `details.mensaje`), `[data-read-label]`, `[data-marcar-leido]` (A y B), `[data-unread-count]`; `.is-entering` al marcarse leído.

**Gestionar proyecto**
- Grupo por perfil `[data-cupo-group][data-cupo][data-ocupados][data-cupo-estado="libre|lleno"].is-lleno` con `[data-cupo-label]`, `[data-cupo-fill]` (ancho %), `[data-cupo-full-note]`, `[data-pendientes]`, `[data-aceptadas]`.
- Postulante `[data-item][data-estado="pendiente|aceptada|rechazada"]` (A `li.postulante`, B/C `.postulante`): al aceptar se mueve de `[data-pendientes]` a `[data-aceptadas]` y recibe `.is-entering`; `[data-show-on-accept]` (contacto) pasa a visible.
- Logros `[data-logros] li[data-estado="cumplido|pendiente"].is-cumplido` (`.is-entering` al cambiar o al agregarse), `[data-progress-fill]`, `[data-progress-text]`.
- Estado del proyecto `#proyecto-estado` (A) / `#estado-proyecto` (B, C) con `data-estado="abierta|finalizado|eliminado"`.
- Diálogos `dialog#dlg-finalizar`, `dialog#dlg-eliminar` (nativos; `::backdrop` disponible).

## 7. Pendientes y responsables

| Pendiente | Responsable |
|---|---|
| Elegir dirección (o mezcla) para la entrega 3 | Nicolas / grupo 7 |
| Auditoría independiente con `ux-ui-reviewer` (sesión aparte), ahora también del movimiento (§8) | Nicolas |
| Movimiento: probar en Safari y Firefox reales (acá solo Chromium) y con «Reducir movimiento» del sistema, no emulado | Nicolas / auditoría |
| Movimiento: la base `knowledge/` no tiene tema de motion (duraciones, curvas, coreografía); conviene ingerirlo antes de la entrega 3 | `ux-ui-knowledge` |
| Movimiento: decidir si las transiciones de color (estado, hover, tema) en A y B se aceptan como excepción a «solo transform/opacity» (§8) | Nicolas |
| Contenido real: cifras, colectivos, textos de «cómo funciona» (todo provisorio) | grupo 7 |
| Localidad: ¿select dependiente de provincia o texto libre? | grupo 7 |
| C: decidir si se agrega el botón «Marcar como leído» fuera del `details` como en A y B | Nicolas |
| B: la ficha lateral de Gestionar no se actualiza al aceptar ni al marcar logros (dice «al abrir») | constructor, si se elige B |
| C: en móvil el buscador del hero queda bajo el pliegue (titular afiche); B y C con cabecera de 2–3 filas en móvil | constructor, si se eligen |
| Mapa: contorno aproximado, no cartográfico; el mapa no aplica filtros | grupo 7 decide si alcanza |
| Sin evidencia: lector de pantalla, recorrido completo solo con teclado, zoom 200 %, rendimiento (Lighthouse/CWV), comprensión con personas reales | auditoría / pruebas con usuarias |

## 8. Movimiento (2026-11-09, segunda pasada)

Movimiento con propósito: cada animación explica un cambio de estado o de lugar. Nada decorativo: las cifras de la landing siguen fijas; no hay parallax, scroll-jacking ni fondo animado. Las tres direcciones comparten ganchos (§6) y `shared/app.js`; lo que cambia es el CSS.

### 8.1 Reglas que se cumplen (y dónde se desvían)

- **Solo `transform` y `opacity`** en lo que se mueve (y `clip-path` en C). Las barras de cupo y avance cambian de ancho al instante y la animación es `scaleX` por Web Animations API (FLIP: del ancho previo al nuevo), sin animar `width`.
- **Duraciones 120–300 ms** salvo los esqueletos (1,4–1,8 s en bucle), que se apagan con `prefers-reduced-motion`.
- **El estado nunca espera a la animación:** `data-estado`, contadores, cupo, botones deshabilitados, nota de cupo y foco cambian en el mismo tick del clic. Lo único diferido es el *traslado* de la tarjeta aceptada a «En el equipo» (sale, y recién entonces entra); el sello «Aceptada» ya está puesto en su lugar desde el primer cuadro.
- **`prefers-reduced-motion: reduce`** pone todos los tokens en 0 ms y quita esqueletos animados, giro y desplazamientos de hover. Con 0 ms, `transicion()` es síncrona: el DOM queda igual que antes de esta pasada.
- **Desvío declarado (A y B):** además de transform/opacity se funden **colores** (`background-color`, `color`, `border-color`, `box-shadow`) en indicadores de estado, botones, pestañas y en el cambio de tema, y `r`/`stroke-width` del marcador SVG. Motivo: el cambio de tema no puede hacerse de otro modo y «atenuar el indicador de leído» es un cambio de color; son superficies chicas y sin relayout. En A, la sombra desplazada acompaña al papel (permitido en el pedido). **C no funde nada**: los colores cortan en seco (es su personalidad). A decidir por Nicolas (pendiente §7).
- **Sin librerías:** CSS + `Element.animate()` nativo; rutas relativas; `localStorage` sigue en `try/catch`.
- **Diálogos:** entrada y salida con `transition-behavior: allow-discrete` + `@starting-style` + `overlay` (Baseline 2024 «newly available»; *criterio propio, sin respaldo en la base*). Donde no exista soporte, el diálogo aparece y desaparece al instante, como antes.

### 8.2 Tokens finales

| Token | A comunitaria | B técnica | C editorial |
|---|---|---|---|
| `--motion-duracion-corta` | 160 ms | 100 ms | 120 ms |
| `--motion-duracion-media` | 280 ms | 140 ms | 180 ms |
| `--motion-curva` (entradas) | `cubic-bezier(0.34, 1.45, 0.64, 1)` (back-out, rebote leve) | `cubic-bezier(0, 0, 0.2, 1)` (ease-out seco) | `steps(4, end)` |
| `--motion-curva-salida` | `cubic-bezier(0.4, 0, 0.8, 0.6)` | `cubic-bezier(0.4, 0, 1, 1)` | `steps(3, end)` |
| `--motion-curva-estado` (color, hover) | `cubic-bezier(0.2, 0, 0.2, 1)` | igual que la curva | `steps(2, end)` (casi no se usa) |
| `--motion-escalon` (entre tarjetas) | 45 ms, máx. 6 pasos | 20 ms | 40 ms |
| `--motion-desplazamiento` | 10 px (6 px en paneles) | 4 px (0 en paneles) | no hay: se revela con `clip-path` |
| Esqueletos | brillo 1,8 s, ease-in-out, desfasado por línea | barrido 1,4 s + «◌» girando 1,2 s | franja de tinta al 8 % en `steps(6)`, 1,6 s |
| Con `reduce` | todo 0 ms / `linear`; sin brillo; sin hover desplazado | ídem; sin giro | ídem |

### 8.3 Qué anima cada gancho

| Gancho | A comunitaria | B técnica | C editorial |
|---|---|---|---|
| `.is-entering` genérico (tarjetas tras filtrar, nota de cupo, logro nuevo, ítem que llega a aceptadas) | sube 10 px y escala 0,985 → 1 con rebote; escalonado 45 ms | sube 4 px + fundido, 140 ms | se imprime de izquierda a derecha (`clip-path` en 4 golpes); escalonado 40 ms |
| `.is-leaving` (tarjeta que sale de pendientes) | se desliza 14 px a la derecha con 1° de giro y se funde | sube 4 px y se funde | se corta hacia la derecha en 3 golpes |
| Cambio de estado **en el lugar** (retirar, rechazar, finalizar): la tarjeta no se mueve | el sello cae: escala 1,4 y −6° → reposo con rebote | el badge se reescribe (fundido 2 px) | el sello cae en 3 golpes |
| Marcar leído | fondo del sobre y de «Nuevo/Leído» se funden en 280 ms | punto y etiqueta se funden en 140 ms | el sello «Leído» cae en 3 golpes |
| Toast (retirar) | entra desde abajo (24 px) con rebote; se va en 160 ms | entra 8 px, se va en fundido de 100 ms | se imprime de izquierda a derecha; se corta hacia la derecha |
| Pestañas (`[role=tabpanel]`) | fundido + 6 px, sin rebote | fundido 140 ms | baja por franjas (`clip-path` de arriba abajo) |
| Lista ↔ mapa (`[data-view-panel]`) | fundido + 6 px | fundido | corte en 3 pasos de opacidad |
| Tarjeta ↔ marcador (`.is-highlight`) | sombra del papel y `r` del pin con la misma duración (160 ms) | inset y fondo de la fila + `r`/trazo del pin, 100 ms | instantáneo, a propósito |
| Barras de cupo y avance | `scaleX` 280 ms con rebote | `scaleX` 140 ms | `scaleX` en 4 golpes |
| Cupo lleno | botones «Aceptar» se funden a deshabilitado (160 ms); la nota entra con `.is-entering`; la columna cambia de fondo | ídem en 100 ms | la nota se imprime; cabecera invertida de golpe |
| Diálogos finalizar/eliminar | el papel se apoya (16 px, escala 0,96 → 1 con rebote); velo en fundido | 4 px + fundido, 140 ms | el bloque baja por franjas; velo en 2 pasos |
| Cambio de tema (`html.is-theming`) | todo se funde 280 ms | todo se funde 140 ms | corte seco (sin transición, decidido) |
| Hover / foco en CTAs | el botón se levanta 1 px con sombra; al apretar se apoya 2 px; `.btn--fantasma` y deshabilitados no se mueven | solo color, 100 ms | sin transición (inversión de color instantánea) |
| Landing | sin estados dinámicos; cifras fijas | ídem | ídem |

### 8.4 Cambios fuera del alcance de «animar» (declarados)

- `c-editorial/estilos.css`: `.proyecto[hidden] { display: none; }`. Preexistente: `.proyecto { display: grid }` pisaba el `display: none` de `[hidden]`, así que en C las tarjetas filtradas (y el estado vacío `?q=ushuaia`) seguían a la vista. Lo destapó la aserción nueva «filtrar y limpiar». Solo C estaba afectada (verificado en las 4 páginas de las 3 direcciones).
- `shared/app.js`: `transicion()` acepta un extra de ms y es síncrona a 0 ms; `ancho()`/`animarAncho()` para barras; aceptar en dos fases; `--escalon` al filtrar; `html.is-theming`; la nota de cupo recibe `.is-entering` solo cuando pasa de oculta a visible.

### 8.5 Mediciones de esta pasada (reales, 2026-11-09, Chromium por Playwright, servido por HTTP)

Registro completo en `~/2026/personal/ux-ui-reviewer/reviews/codigo-a-voluntad-maquetas/2026-11-09-movimiento/`.

- `check-web` a 400 y 1280 en las 12 pantallas + comparador + `explorar?cargando=1` de cada dirección (16 URLs): **todas PASS**; B/landing con los mismos 2 avisos UX-D5 de la ronda anterior (texto sobre la cuadrícula del hero). A/explorar falló una vez por `ERR_CONNECTION_CLOSED` al pedir Google Fonts (red) y pasó al repetirla.
- Interacciones (`interacciones.mjs`, 3 direcciones × 400 y 1280): **264/264 OK** en modo normal y **258/258 OK** con `prefers-reduced-motion: reduce` emulado. Además de lo que cubría la ronda anterior, verifica: tokens > 0 (o = 0 con reduce), esqueletos con animación (o estáticos), tarjetas reaparecidas con `.is-entering` y sin restos al terminar, toast con animación en curso y quitado del DOM al cerrarse, la tarjeta retirada no se desplaza, estado/cupo/nota/botones/foco al instante tras aceptar, la **misma** tarjeta sale con `.is-leaving` y llega a aceptadas (A ~250 ms, B ~120 ms, C ~165 ms; con reduce, en el mismo tick), barras con animación de transform (ninguna con reduce), diálogo visible al terminar su entrada y `display: none` tras cerrarse, cambios de `close`/`toggle` en < 100 ms (son tareas encoladas por especificación, no esperas de animación), tema aplicado al instante, sin scroll horizontal tras filtrar, sin errores de consola.
- Videos `.webm` a 1280 por dirección con todo el recorrido (`interacciones/video-*/`) y capturas al inicio y al final de las transiciones clave.
- **Sin evidencia:** Safari y Firefox, «Reducir movimiento» real del sistema, costo de pintura en móvil modesto, percepción con personas.

---

# Ronda 2 (2026-11-10): tres conceptos a partir de A

La dirección elegida fue **A, comunitaria y cálida**. De ahí salen tres conceptos **menos cargados**, cada uno con paleta, tipografía, formas y detalles propios, en `a1-patio/`, `a2-huerta/` y `a3-cuaderno/`. Comparten `shared/app.js` (con los ganchos del §6) y el contenido de `CONTENIDO.md`. Entonces nada estaba aprobado; se eligió **A2 Huerta**, que siguió en la iteración 2 (Parte I). El trabajo no se auditó a sí mismo.

## 9. Brief de la ronda

| Punto | Valor | Estado |
|---|---|---|
| Base | Dirección A; se conserva intacta como referencia (`a-comunitaria/`), B y C se conservan con enlace secundario | confirmado (pedido) |
| «Menos cargados» | Más aire, menos decoración, menos elementos compitiendo; primero lo principal, lo secundario en disclosure o «Más filtros» | confirmado |
| Contenido que se mantiene | Landing: doble entrada por rol, cifras, buscador en el hero. Explorar: filtros completos (progresivos), cupos, avance, lista/mapa. Mi actividad: estados, retirar, mensajes. Gestionar: postulaciones con cupo, avance, logros | confirmado |
| Diferenciación | Paleta distinta en claro y oscuro con AA; tipografía, formas y radios, ilustración/iconografía/textura, tratamiento de tarjetas y estados; movimiento con propósito | confirmado |
| Correcciones de la auditoría 2026-11-09 | Parche 01 (foco), paso siguiente en tarjetas (H2), sin scroll a 320 (H3), nombres accesibles (H8), aviso reversible en aceptar/rechazar (H4; Huerta lo cambió por confirmación al rechazar, Parte I) | confirmado |
| Detalle de proyecto | Se agrega `proyecto.html` como **boceto** (un solo ejemplo, el proyecto 1) para cerrar el paso «ver el proyecto y postularse»; no estaba en el alcance original | inferido (H2 lo pedía «aunque sea próximamente») |
| Nav | Se quitan los ítems «próximamente» (Buscar colaboradoras, Mi perfil, Mi organización) para alivianar la cabecera | inferido; volverían como menú de cuenta |
| Cifras, textos, personas | Siguen siendo de ejemplo y provisorios | confirmado |

No hubo ronda de preguntas: el pedido respondía el brief; lo inferido queda marcado arriba.

## 10. Qué se alivianó respecto de A (común a los tres)

- Sin sección «Qué es» (su idea va en la bajada del hero y en la línea «Los contactos se comparten recién cuando el colectivo acepta»).
- Cabecera de una fila: marca, dos enlaces, «Crear cuenta» y tema. Sin ítems «próximamente». El botón de tema muestra su estado (relleno + «✓» o ícono de sol), H12.
- Franja de maqueta a una línea gris y chica (antes una banda de color).
- Hero sin ilustración de barrio: cada concepto trae una ilustración chica en una o dos tintas (o formas planas), nunca detrás del texto.
- Cifras sin cajas rotadas ni sombras: una fila de números.
- Roles con tres pasos cortos y un solo botón cada uno.
- Tarjetas: sin «Perfiles buscados» como título (el `ul` lleva `aria-label`), colectivo y localidad en una línea, pie con estado + avance + **acción** («Ver y postularme» en abiertas; «No recibe postulaciones · Ver proyecto» en cerradas).
- Explorar: buscador y provincia visibles; convocatoria y perfiles en `details` «Más filtros» cerrado por defecto en todos los anchos (A lo abría en escritorio). Un solo anuncio al filtrar (sin `aria-live` duplicado, H11). Mapa y lista del mapa siguen el filtro (H7).
- Mi actividad: el resumen de estados es una frase, no tres píldoras; postulaciones en filas con borde izquierdo de color (no grilla de papeles con sombra).
- Gestionar: perfiles apilados a todo el ancho (no tres columnas); cupo como línea de texto + barra fina; nota de cupo con borde izquierdo (no caja con borde completo).
- Estados sin relleno pesado: punto + texto (A1), píldora pálida (A2) o sello con borde (A3).
- Esqueletos con brillo **finito** (3 iteraciones ≈ 5 s) en vez de infinito (H10, WCAG 2.2.2).
- Diálogos y toast conservados; el toast ahora también cubre aceptar y rechazar.

## 11. Correcciones de la auditoría aplicadas en `shared/app.js` (afectan también a a/b/c)

| Hallazgo | Cambio | Verificación |
|---|---|---|
| H1 foco en otra persona (parche 01) | Aplicado tal cual: tras aceptar el foco va al resumen de cupo; tras rechazar queda en la tarjeta. En las direcciones archivadas, mientras el aviso está abierto el foco va a la acción del aviso (igual que Retirar) y al cerrarse vuelve a ese destino; en Huerta el aviso no roba el foco (Parte I) | `interacciones.mjs`: un segundo Enter revierte lo propio y nadie más cambia de estado; `control-abc.mjs` 48/48 en a/b/c |
| H4 aceptar y rechazar sin forma de revertir | En las direcciones archivadas, aceptar y rechazar muestran el mismo aviso reversible que Retirar (6 s, pausa con hover/foco): revertir aceptar devuelve la tarjeta a pendientes, baja el cupo, vuelve a habilitar los «Aceptar» y oculta el contacto. En Huerta se resolvió distinto, porque el backend no revierte: rechazar pide confirmación, aceptar es directo y el aviso breve no tiene acción (Parte I, I.3 y I.4) | ídem |
| H7 mapa sin filtro | `aplicar()` oculta también `.mapa-pin[data-pin]` (por `style.display`, el `<g>` no tiene `hidden`) y el `li[data-pin]` de la lista | 1 tarjeta / 1 marcador / 1 ítem al filtrar por Mendoza |
| H8 nombres accesibles | En los tres conceptos: `Aceptar<span class="visually-hidden"> a Tomás Aguirre</span>` (patrón de C); también en Retirar y Marcar como leído | 8 botones con nombre «Aceptar a … / Rechazar a …» |
| Anuncio duplicado | Aceptar/rechazar ya no llaman a `anunciar()`: el toast es región viva | — |

Decisión abierta entonces (grupo 7): el mapa de sitio pide confirmación solo para bajas. Se resolvió en la iteración 2 de Huerta: rechazar, dar de baja y eliminar piden confirmación; aceptar y retirar son directos (Parte I, I.3).

## 12. Los tres conceptos

### A1 · Patio (`a1-patio/`)
«La sobremesa en el patio.» Sereno, cálido, de bordes finos.
- **Paleta claro:** fondo lino `#F7F1E8`, superficie `#FFFDFA`, alt `#EEE4D4`, texto `#2B241E`, suave `#645548`, acción terracota `#A8421F` (hover `#83311A`, texto `#FFFFFF`), apoyo oliva `#4F6324`, resalte arcilla `#E8B86B`, borde `#D8CBB8`, borde-control `#8A7A68`, foco `#2B241E`; éxito `#3E6B2E`/`#E5EEDD`, advertencia `#8A5A00`/`#FBEBC8`, error `#A3261B`/`#F8E0DA`.
- **Paleta oscuro:** fondo `#1C1714`, superficie `#262019`, alt `#332A22`, texto `#F2EAE0`, suave `#C9BBAA`, acción `#EA946E` (texto `#1C1714`), apoyo `#B3C976`, resalte `#E8B86B`, borde `#3F342A`, borde-control `#9C8C7A`, foco `#E8B86B`; éxito `#9CC587`/`#24301F`, advertencia `#E8B86B`/`#3A2E12`, error `#FF8A7A`/`#3C1D18`.
- **Tipografía:** Fraunces (títulos, 500/600, ejes ópticos) + Nunito Sans (texto). 17 px.
- **Qué lo hace distinto:** serif cálida; bordes de 1 px sin sombras; radios 6/10/14 px; el azulejo (`hr.azulejo`, repetición de arcilla) como único ornamento; ilustración de línea en una tinta (mesa, notebook, mate, planta); estados como punto + texto; tarjetas de postulación con borde izquierdo de color por estado; pestañas subrayadas; iconos de trazo.
- **Movimiento:** 140/220 ms, `cubic-bezier(0.2,0,0,1)`, sin rebote; entradas suben 4 px y se funden; el sello se funde en el lugar; escalón 30 ms.

### A2 · Huerta (`a2-huerta/`)
«Canteros y hojas.» Fresco, abierto, sin bordes.
- **Paleta claro:** fondo `#F3F5EE`, superficie `#FFFFFF`, alt `#E6ECDD`, fuerte `#D6DFCB`, texto `#17211C`, suave `#4F5D55`, acción verde `#176B5C` (hover `#115447`, texto `#FFFFFF`), apoyo mostaza oscura `#8A5B00`, resalte mostaza `#E5B544`, borde `#CFD8C8`, borde-control `#6F7E74`, foco `#176B5C`; éxito `#176B5C`/`#DCEFE8`, advertencia `#8A5B00`/`#FBF0CF`, error `#B3261E`/`#F9E1DE`. Sombra `0 1px 2px rgb(23 33 28/.06), 0 8px 24px rgb(23 33 28/.08)`.
- **Paleta oscuro:** fondo `#121A16`, superficie `#1B2520`, alt `#253129`, fuerte `#324038`, texto `#EAF0EA`, suave `#B5C3B9`, acción `#6FCBB6` (hover `#8EDBC9`, texto `#121A16`), apoyo y resalte `#E5B544`, borde `#34423A`, borde-control `#8C9A91`, foco `#E5B544`; éxito `#6FCBB6`/`#1D3A32`, advertencia `#E5B544`/`#3A3012`, error `#FF8A7A`/`#3C1D18`. Sombra casi nula.
- **Tipografía:** Bricolage Grotesque (títulos, 600/700, opsz) + Figtree (texto). 17 px.
- **Qué lo hace distinto:** cero bordes (todo se separa por color pálido o sombra difusa); radios 10/16/20 px y botones píldora; estados como píldoras de fondo pálido; pestañas como control segmentado; iconos rellenos; hero centrado con dos hojas (verde y mostaza) y el buscador en una bandeja blanca; cifras y roles como «canteros» de color pálido; Explorar con filtros en barra horizontal y grilla debajo (sin sidebar); Gestionar con fichas de cabecera pálida; mapa con tierra plana sin trazo.
- **Movimiento:** 120/200 ms, `cubic-bezier(0.22,1,0.36,1)`; entradas `scale(0.98)→1` + fundido; sin desplazamiento; toast sube 12 px.

### A3 · Cuaderno (`a3-cuaderno/`)
«El cuaderno del comedor.» Preciso, legible, cercano.
- **Paleta claro:** fondo papel `#FFF8EC`, superficie `#FFFFFF`, alt `#F5EAD3`, fuerte `#EBDCBE`, texto tinta `#1F2A44`, suave `#4E5873`, acción azul tinta `#1F3F8F` (hover `#16306E`, texto `#FFFFFF`), apoyo ladrillo `#B5462A`, resalte damasco `#FFC98A`, borde `#D9CFBD`, borde-control `#7B8099`, foco `#B5462A`; éxito `#2E6B3A`/`#E3EFDF`, advertencia `#8A5A00`/`#FBEBC8`, error `#A3261B`/`#F8E0DA`.
- **Paleta oscuro:** fondo `#141A2B`, superficie `#1D2538`, alt `#28314A`, fuerte `#343E5C`, texto `#EEF0F7`, suave `#B7BED3`, acción `#9DB8FF` (hover `#B9CCFF`, texto `#141A2B`), apoyo `#FF9F75`, resalte `#FFC98A`, borde `#3A4463`, borde-control `#8F97B3`, foco `#FFC98A`; éxito `#8FD39A`/`#22341F`, advertencia `#FFC98A`/`#3A2E12`, error `#FF8A7A`/`#3C1D18`.
- **Tipografía:** Rubik (títulos, 500/600) + Atkinson Hyperlegible (texto). 17 px.
- **Qué lo hace distinto:** radios 4–6 px, bordes de 1,5 px color tinta, sin sombras; «margen de cuaderno» (línea izquierda ladrillo o azul en hoja, buscador, roles, perfiles y postulaciones) y renglones punteados como separadores; palabra clave del h1 con `<mark>` damasco; cifras subrayadas en damasco; estados como sellos rectangulares en mayúsculas chicas; cupos como palabras subrayadas (sin píldoras); iconos de trazo 2 px con terminaciones cuadradas; ilustración de hoja con lista y tildes; Explorar en renglones numerados a todo el ancho con índice de filtros; Mi actividad como registro en filas; pestañas como solapas que se unen al panel (apiladas en móvil).
- **Movimiento:** 100/160 ms, `cubic-bezier(0.3,0,0.1,1)`; entradas deslizan 6 px desde la izquierda; sello con `rotate(-3deg)→0`; toast sube 10 px.

Todas las paletas se verificaron con `lib/contrast.mjs` (texto/fondo, texto/superficie, acción/fondo, texto sobre acción, estados sobre su fondo, foco y bordes de control a 3:1) antes de escribir CSS.

## 13. Mediciones de la ronda (reales, 2026-11-10, Chromium por Playwright, servido por HTTP en 127.0.0.1:8123)

Registro completo en `~/2026/personal/ux-ui-reviewer/reviews/codigo-a-voluntad-maquetas/2026-11-10-tres-conceptos-a/` (`checks/`, `interacciones/`, `registro.md`). Scripts: `check-tema.mjs` (los checks `UX-D*` del plugin con `colorScheme` y `reducedMotion` emulados), `interacciones.mjs`, `control-abc.mjs`.

- `check-web` a **320, 360, 400, 768 y 1280** px, 15 pantallas (3 conceptos × 5) + comparador + `?cargando=1` y `?q=ushuaia` de cada concepto, en **claro, oscuro, claro+reduce y oscuro+reduce** (22 URLs × 4 modos): **88/88 PASS, 0 errores, 0 avisos** (`checks/final/`). Avisos corregidos en el camino: objetivos de 27–36 px en enlaces de la franja y de sección, botones Lista/Mapa, líneas > 80 caracteres, `<mark>` de A3 en oscuro (1,32:1).
- Interacciones (`interacciones.mjs`, 3 conceptos × 320/400/1280): 53 aserciones por combinación, **477/477 OK en modo normal y 477/477 OK con `prefers-reduced-motion: reduce` emulado**. Cubre: landing (buscador, dos entradas, cifras, destacados con enlace al detalle, sin scroll horizontal), tema al instante, vacío, carga con brillo finito, 8 tarjetas con enlace y acción, cupos, filtro que también vacía el mapa, reaparición escalonada, lista↔mapa con hover/foco/Enter, detalle con «Postularme» solo donde hay lugar, retirar, marcar leído, nombres accesibles, Aceptar deshabilitado con `aria-describedby`, **aceptar con teclado: el foco queda fuera de las acciones de otra persona y un segundo Enter no cambia a nadie más**, aceptar y esperar (tarjeta en «En el equipo» con contacto, foco fuera de acciones ajenas), rechazar, logros (error, cargar, marcar), diálogo finalizar, sin scroll horizontal en las 5 páginas, sin errores de consola.
- Control de regresión de `shared/app.js` sobre a/b/c (`control-abc.mjs`, 1280, normal y reduce): **48/48 OK**.
- **Sin evidencia:** lector de pantalla real, Safari y Firefox, «Reducir movimiento» real del sistema, zoom 200 %, Lighthouse/CWV, comprensión con personas de los dos lados.

### 13.1 Resultados por concepto

| Concepto | check-web (5 pantallas + 2 estados × 4 modos × 5 anchos) | Interacciones normal / reduce |
|---|---|---|
| A1 Patio | 28/28 PASS, 0 avisos | 159/159 · 159/159 |
| A2 Huerta | 28/28 PASS, 0 avisos | 159/159 · 159/159 |
| A3 Cuaderno | 28/28 PASS, 0 avisos | 159/159 · 159/159 |
| Comparador | 4/4 PASS, 0 avisos | — |

## 14. Rúbrica (juicio del constructor, a validar por la auditoría)

| Criterio | A1 | A2 | A3 | Nota |
|---|---|---|---|---|
| UX-A1 Comprensión | pasa | pasa | pasa | A 400 px se ven titular, bajada y buscador sin scroll en los tres |
| UX-A2 Jerarquía | pasa | pasa | pasa | Un foco por sección; menos elementos compitiendo que en A |
| UX-A3 Flujo | parcial | parcial | parcial | Explorar → detalle (boceto) → «Postularme» → Mi actividad. Falta autenticación y el detalle real |
| UX-A4 Contenido | pasa | pasa | pasa | Datos de ejemplo marcados; el aviso de rechazar dice qué pasó |
| UX-A5 Accesibilidad | parcial | parcial | parcial | axe y checks sin errores, nombres accesibles, foco verificado; sin lector de pantalla real |
| UX-A6 Adaptación | pasa | pasa | pasa | 320–1280 sin desborde en claro y oscuro |
| UX-A7 Sistema visual | pasa | pasa | pasa | Tokens únicos por concepto, consistentes en las 5 pantallas |
| UX-A8 Identidad | sin evidencia | sin evidencia | sin evidencia | Es lo que se va a elegir |
| UX-A9 Respuesta | pasa | pasa | pasa | Carga, vacío, aviso breve en 3 acciones, cupo lleno, error de formulario, confirmaciones |
| UX-A10 Acción principal | pasa | pasa | pasa | Un primario por pantalla; en tarjetas la acción es secundaria |
| UX-A11 Rendimiento percibido | sin evidencia | sin evidencia | sin evidencia | Sin Lighthouse; fuentes de Google sin medir |

## 15. Pendientes de la ronda y responsables

| Pendiente | Responsable |
|---|---|
| Elegir concepto (o mezcla) para la entrega 3 | Nicolas / grupo 7 |
| Auditoría independiente de los tres conceptos con `ux-ui-reviewer` (sesión aparte) | Nicolas |
| ~~Decidir cómo se corrige aceptar y rechazar sin confirmación (H4)~~ Resuelto en Huerta: rechazar pide confirmación (Parte I, I.3) | — |
| ~~Detalle de proyecto real~~ Resuelto en Huerta: `proyecto.html` completa y `postularme.html` (Parte I, I.2) | — |
| ~~H5 (auditoría): filtros en el celular~~ Resuelto en Huerta con chips que se aplican solos (Parte I, I.3) | — |
| Foco al salir del toast con Tab: va al final del documento (comportamiento heredado de Retirar); evaluar `Escape` para cerrar y devolver el foco | constructor |
| ~~Definir menú de cuenta~~ Resuelto en Huerta con la barra inferior y «Cuenta» (Parte I, I.3) | — |
| Contenido real: cifras, colectivos, textos (todo provisorio) | grupo 7 |
| Sin evidencia: lector de pantalla, Safari/Firefox, reduce real, zoom 200 %, rendimiento, pruebas con personas | auditoría / pruebas con usuarias |
