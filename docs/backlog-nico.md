# Backlog de Nico para la Entrega 3

Código a Voluntad · grupo 7 · 14/11/2026 · versión 1.0

Sale de la [review de E3](review-entrega-3.md), los [lineamientos](ux/lineamientos-maqueta-iteracion-2.md), las [decisiones de la maqueta](ux/decisiones-maqueta.md), un relevamiento del código del 14/11 y una ronda de 40 preguntas respondidas por Nico el 14/11.

**Alcance:** la columna de Nico en la división de trabajo de la review, la revisión de UI de las pantallas de Tomás y Bruno y el cierre de la maqueta v2. El backend ya asignado a Tomás y Bruno no se toca: figura como dependencia. El backend nuevo que no tenía dueño lo toma Nico, salvo el filtro por provincia, que decidió pedírselo a Bruno (D11).

**Objetivo:** trabajo completo. La fecha está cerca; si no alcanza, Nico recorta a mano siguiendo la prioridad.

## Cómo leerlo

| Prioridad | Significa                                                              |
| --------- | ---------------------------------------------------------------------- |
| **P0**    | Obligatorio por el enunciado, o bloquea a Tomás, a Bruno o a otro ítem |
| **P1**    | Obligatorio o de calidad, pero no bloquea a nadie                      |
| **P2**    | Extra decidido por el grupo; es lo primero que se recorta              |
| **P3**    | Deseable; solo si sobra tiempo                                         |

Tamaño: S (hasta medio día), M (un día), L (dos días o más). Los ids `N-xxx` son de Nico; los `X-xx` son dependencias que resuelve otra persona.

## 1. Estado relevado el 14/11

- **Backend** (`origin/dev`, `23ce625`, 13/11): ninguno de los hallazgos B1 a B9 está cerrado. Lo único nuevo desde la review es el CI. B3, B5, B7 y B8 están parciales. De los siete ítems de «backend nuevo» no existe ninguno completo.
- **Maqueta a2-huerta:** U1 a U5 y U8 a U11 están resueltos en los archivos; U6 y U7 quedan para React. **Toda la iteración 2 está sin commitear** (7 archivos modificados y `fuentes/` sin trackear) y el README de la maqueta quedó viejo. Siguen siendo 5 pantallas.
- **Front:** `src/` es la plantilla de Vite con un test de humo. Las dependencias y el CI (lint, formato, tests, build) ya están. El CI no corre Cypress.
- **Lo que piden los lineamientos y no existe:** `catalogo.html`, `docs/ux/flujos/`, el parámetro `?estado=`, el token `--color-accion-positiva` y los `--medida-quiebre-*`.

## 2. Decisiones de la ronda del 14/11

Las marcadas con ⚠ cambian algo ya escrito en la review, en los lineamientos o en las decisiones de la maqueta. Hay que validarlas con el grupo.

| #   | Tema                              | Decisión                                                                                                                                                                                                                                      |
| --- | --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | Dónde se diseña                   | El destino es React. Las decisiones estéticas se exploran antes con un boceto recortado a lo que se discute (HTML, artifact o imagen)                                                                                                         |
| D2  | Maqueta v2 terminada              | Commit de la iteración 2, documentos al día, decisiones nuevas aplicadas a las 5 pantallas y tres pantallas clave nuevas en HTML: login y registro, página de proyecto y postulación                                                          |
| D3  | Contrato                          | Las pantallas con datos esperan a que el bloque 0 del backend esté mergeado. Mientras, se avanza con la base, los componentes y el catálogo                                                                                                   |
| D4  | Estados y tests                   | MSW con el contrato final, solo en los tests y en `/catalogo`. La app corre contra la API real                                                                                                                                                |
| D5  | ⚠ Postulación anónima             | Opcional, como en el backend de hoy: la persona elige con un checkbox. Revierte «siempre anónima hasta aceptar» de la review                                                                                                                  |
| D6  | ⚠ Tarjeta de postulación          | Nombre visible con enlace al perfil público, o «Postulación anónima N». El contacto, siempre recién al aceptar. Reemplaza la decisión 13 de la maqueta                                                                                        |
| D7  | Anónima ya aceptada               | Anónima solo hacia el público. El colectivo dueño ve nombre y contacto después de aceptar. En la página pública aparece como «Persona anónima» ocupando el lugar                                                                              |
| D8  | ⚠ Postularse                      | Una pantalla de confirmación, sin pasos: resumen del perfil, qué se comparte y cuándo, checkbox de anónima y botón «Postularme a ‹perfil›». Reemplaza el «checkout» de 2 pasos                                                                |
| D9  | Sesión vencida                    | Aviso, login y regreso a la ruta de origen. Lo escrito en un formulario se conserva en `sessionStorage`                                                                                                                                       |
| D10 | Finalizar un proyecto             | El backend debe cerrar las pendientes en cascada. Ya se le pasó a Tomás. El texto de la maqueta se mantiene si él lo confirma                                                                                                                 |
| D11 | Filtro por provincia              | Se le pide a Bruno junto con B5. El chip de provincia queda oculto hasta que exista                                                                                                                                                           |
| D12 | Enums                             | Constantes con rótulos en español en un módulo del front. Sin endpoint nuevo                                                                                                                                                                  |
| D13 | Navegación móvil                  | Se decide con un A/B visual a 375 px: menú en la cabecera o barra inferior con sesión                                                                                                                                                         |
| D14 | Página de proyecto                | Se decide con un A/B visual: una página con secciones y anclas, o subrutas                                                                                                                                                                    |
| D15 | Token de acción positiva y barras | Se decide viendo la diferencia. El token se crea solo si hace falta                                                                                                                                                                           |
| D16 | Modo oscuro                       | Sigue al sistema hasta que se elige claro u oscuro con el interruptor de la cabecera (sol y luna); la elección se recuerda en `localStorage`. «Usar el tema del sistema» se quitó del pie (decisión 72): una vez elegido, el tema se mantiene |
| D17 | Estilos                           | CSS Modules por componente, con tokens y base globales                                                                                                                                                                                        |
| D18 | Primitivas de foco complejo       | Radix UI (Dialog, DropdownMenu, Popover), sin estilos propios                                                                                                                                                                                 |
| D19 | Catálogo                          | Ruta `/catalogo` dentro de la app, solo en desarrollo                                                                                                                                                                                         |
| D20 | Registro                          | Elección de rol y después un Stepper de hasta 3 pasos con resumen                                                                                                                                                                             |
| D21 | Iconos                            | El sprite propio, portado a un componente `Icon`                                                                                                                                                                                              |
| D22 | ⚠ Voz                             | Neutra en toda la interfaz, con una excepción de marca en la portada: «los que saben de software»                                                                                                                                             |
| D23 | Cifras de la landing              | Superada por N-402: salen de `GET /cifras` (X-12), con período y fuente. Las inventadas salen                                                                                                                                                 |
| D24 | Mapa                              | Leaflet con un marcador por provincia (centroides en el front) y lista equivalente                                                                                                                                                            |
| D25 | ⚠ Fichas de flujo                 | Solo para las pantallas que construyen Tomás y Bruno, en versión corta. Las de Nico van directo a React                                                                                                                                       |
| D26 | Handoff                           | Ficha más boceto recortado solo de lo dudoso. El resto se arma con el catálogo                                                                                                                                                                |
| D27 | Revisión de UI                    | Plantilla de PR con la lista «pantalla lista», chequeo automático en CI y una pasada del revisor de UX/UI por lote                                                                                                                            |
| D28 | Inicio de cada rol                | Se llega a la sección con pendientes: Mi actividad / Postulaciones, o Mis proyectos                                                                                                                                                           |
| D29 | Bandeja                           | Lista que se expande en el lugar. Al abrir se marca leído y se puede volver a marcar como no leído                                                                                                                                            |
| D30 | Nombres                           | Rutas en español, componentes en inglés, dominio en español como el backend                                                                                                                                                                   |

## 3. Dependencias externas

No son trabajo de Nico. Cada ítem del backlog dice cuáles lo frenan.

| Id   | Qué                                                                                   | Quién | Estado al 14/11                                                       |
| ---- | ------------------------------------------------------------------------------------- | ----- | --------------------------------------------------------------------- |
| X-01 | B1: `GET /colaboraciones` solo aceptadas y finalizadas                                | Tomás | Abierto                                                               |
| X-02 | B2 y B3: sobre paginado único y parámetro de orden                                    | Bruno | Abierto                                                               |
| X-03 | B4: código estable en los errores                                                     | Bruno | Abierto                                                               |
| X-04 | B5: nombre y ubicación del colectivo en el proyecto; título y colectivo en el mensaje | Bruno | Parcial                                                               |
| X-05 | Filtro `?provincia=` en `GET /proyectos` (D11)                                        | Bruno | Hecho (en `dev` del backend; suma los colectivos de alcance nacional) |
| X-06 | B7: seed de demo con postulaciones y colaboraciones                                   | Bruno | Parcial                                                               |
| X-07 | Cascada al finalizar un proyecto (D10)                                                | Tomás | Avisado; hoy las pendientes quedan abiertas                           |
| X-08 | Colaboración anónima visible para el colectivo dueño después de aceptar (D7)          | Tomás | Dice que lo subió en un push sin mergear; **sin verificar**           |
| X-09 | Sesión en el front: login, `/auth/yo`, rutas privadas y manejo del 401                | Tomás | Sin empezar                                                           |
| X-10 | Cliente de API y manejo global de errores                                             | Bruno | Sin empezar                                                           |
| X-11 | Contador de mensajes no leídos                                                        | Tomás | Hecho (`GET …/mensajes/no-leidos` en `dev`; el front lo usa)          |
| X-12 | Endpoint de cifras para la landing                                                    | Bruno | Hecho (`GET /cifras`, en `dev` del backend)                           |
| X-13 | Filtro `?aceptaMensajes=` (true o false) en `GET /colaboradoras` (decisión 90)        | Nico  | Hecho (PR #60, en `dev` del backend; Buscar personas lo usa)          |
| X-14 | `PATCH /habilidades/:id`: cambiar el título de una habilidad (decisión 91)            | Nico  | Hecho (PR #60, en `dev` del backend; `/admin` lo usa)                 |

## 4. Backlog

### Paso 0. Cierre de la maqueta v2

Repositorio: `~/2026/personal/codigo-a-voluntad-maquetas`. No depende de nadie.

| Id    | Prio | Tam | Ítem                                                                                                                                                                       | Listo cuando                                                         |
| ----- | ---- | --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| N-001 | P0   | S   | Commitear la iteración 2 de a2-huerta tal como está                                                                                                                        | Árbol limpio; las 5 pantallas se ven igual que antes del commit      |
| N-002 | P0   | S   | A/B de navegación móvil con sesión a 375 px: menú en la cabecera o barra inferior (D13)                                                                                    | Nico eligió y quedó anotado                                          |
| N-003 | P0   | S   | A/B de la página de proyecto: una página con anclas o subrutas (D14)                                                                                                       | Nico eligió y quedó anotado                                          |
| N-004 | P0   | S   | Comparación visual: «Aceptar» con el verde primario o con un token propio; `AvanceProyecto` y `CupoPerfil` como una barra con rótulo o como dos formas distintas (D15)     | Nico eligió y quedó anotado                                          |
| N-005 | P0   | S   | Aplicar las decisiones nuevas a las 5 pantallas: tarjeta de postulación (D6), ocupante anónimo (D7), cifras (D23), bajada de la portada (D22)                              | Ningún texto contradice las decisiones D5 a D7, D22 y D23            |
| N-006 | P0   | M   | Pantalla nueva en HTML: login y registro por rol, con elección de rol y Stepper (D20)                                                                                      | Pasa la lista «pantalla lista» de los lineamientos (8.2), salvo WAVE |
| N-007 | P0   | M   | Pantalla nueva en HTML: página de proyecto completa con perfiles, ocupantes, avance y enlaces al repo y a producción, según N-003                                          | Ídem                                                                 |
| N-008 | P0   | S   | Pantalla nueva en HTML: confirmación de postulación (D8)                                                                                                                   | Ídem                                                                 |
| N-009 | P1   | S   | README, CONTENIDO y DECISIONES de la maqueta al día                                                                                                                        | No mencionan «Deshacer» ni textos retirados                          |
| N-010 | P1   | S   | Corregir los documentos de este repo: lineamientos y decisiones de la maqueta según D5 a D8, D13 a D15, D18, D19, D22 y D25; unificar el nombre del registro de decisiones | Ningún documento contradice la sección 2                             |
| N-011 | P1   | S   | Mapa del sitio actualizado, con las rutas en español y la tabla de clics por tarea                                                                                         | Cada tarea de la tabla se cumple contando clics sobre el mapa        |

El texto de «finalizar proyecto» no se toca hasta que Tomás confirme X-07.

### Paso 1. Base del front y handoff

Repositorio: este. No depende del backend. Es lo que desbloquea a Tomás y a Bruno.

| Id    | Prio | Tam | Ítem                                                                                                                                                                                                   | Listo cuando                                                                                   |
| ----- | ---- | --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| N-101 | P0   | M   | Tokens, base global, fuentes autoalojadas y tema claro y oscuro según el sistema; quiebres documentados (D17)                                                                                          | Sin colores ni tamaños sueltos fuera de los tokens; la plantilla de Vite ya no está            |
| N-102 | P0   | S   | Radix UI instalado y justificado en el registro de decisiones (D18)                                                                                                                                    | Solo se usan Dialog, DropdownMenu y Popover                                                    |
| N-103 | P0   | M   | Componentes base, lote A: Icon, Button, Field, Select, Checkbox, StatusPill, CupoChip, AvanceProyecto y CupoPerfil (según N-004)                                                                       | Cada uno con su test y su entrada en `/catalogo`                                               |
| N-104 | P0   | M   | Lote B: ConfirmDialog, Toast, Banner, EmptyState, Skeleton, ErrorPage, Breadcrumbs, Pagination y Disclosure                                                                                            | Ídem; el diálogo devuelve el foco y el toast no lo roba                                        |
| N-105 | P0   | M   | Lote C: ProjectCard, PostulanteCard (D6), MessageItem, LogroList, Stepper y chips de filtro con hoja inferior                                                                                          | Ídem                                                                                           |
| N-106 | P0   | M   | Layout y navegación: enlace de salto, cabecera, AccountMenu, navegación móvil (según N-002), SectionNav y pie                                                                                          | Con sesión la cuenta se ve siempre; todo operable con teclado                                  |
| N-107 | P0   | S   | Mapa de rutas en español con una página provisoria por ruta y por rol (D30, D28). Las rutas privadas las conecta Tomás (X-09)                                                                          | Todas las rutas de N-011 existen y el «atrás» funciona                                         |
| N-108 | P0   | M   | `/catalogo`, solo en desarrollo: cada componente en todas sus variantes y estados y, desde el paso 2, una vista de estados de cada pantalla con MSW (D19)                                              | Tomás y Bruno pueden copiar el uso de cualquier componente desde ahí                           |
| N-109 | P0   | M   | MSW: fixtures con el contrato final y handlers, para Vitest y para `/catalogo` (D4)                                                                                                                    | Un solo juego de fixtures; cubre vacío, cargando, error de red, 401, 403 y 404                 |
| N-110 | P0   | M   | Chequeo automático de UI con Cypress y axe sobre `/catalogo`: sin desborde, controles de 44 px o más, sin problemas serios de axe, a 320, 375, 768, 1280 y 1920 px, en claro y oscuro; job en CI (D27) | Falla el CI si un componente rompe alguna regla                                                |
| N-111 | P0   | S   | Plantilla de PR con la lista «pantalla lista» (D27)                                                                                                                                                    | Aparece al abrir un PR                                                                         |
| N-112 | P0   | S   | Módulo de enums con rótulos en español (D12)                                                                                                                                                           | Coincide con los valores del backend; ninguna pantalla escribe un valor a mano                 |
| N-113 | P0   | S   | Módulo de textos y formatos: fechas y cantidades argentinas, y la frase de cada código de error                                                                                                        | Un código desconocido muestra la frase de error inesperado                                     |
| N-114 | P0   | M   | Fichas cortas de flujo para Tomás: login y registro, edición de organización y de colaboradora, postulaciones recibidas, Equipo y bajas de ambos lados, contacto restringido (D25)                     | Cada ficha dice para quién, patrón, endpoints, recorrido, estados con su texto y accesibilidad |
| N-115 | P0   | M   | Fichas cortas de flujo para Bruno: Mis proyectos con alta y edición, perfiles y cupo, logros, búsqueda de colaboradoras con perfil público y envío de mensaje                                          | Ídem                                                                                           |
| N-116 | P1   | M   | Bocetos recortados de lo que cada ficha deje dudoso (D26)                                                                                                                                              | Cada duda marcada en una ficha tiene su boceto y su decisión                                   |

La frase de cada código de error (N-113) se completa cuando Bruno publique los códigos (X-03).

### Paso 2. Pantallas de Nico

Repositorio: este. **Arranca cuando el bloque 0 del backend esté mergeado en `dev`** (D3). Cada pantalla incluye sus estados, su test de integración con MSW y pasa el chequeo automático.

| Id    | Prio | Tam | Ítem                                                                                                                                                       | Frena                                            | Listo cuando                                                                          |
| ----- | ---- | --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------- |
| N-200 | P0   | M   | Acceso a datos: hooks de consulta de proyectos, postulaciones y mensajes sobre el cliente de API de Bruno, con invalidación después de cada cambio         | X-10                                             | Ninguna pantalla llama a la API por fuera de estos hooks                              |
| N-201 | P0   | M   | Landing: buscador, accesos por rol, proyectos destacados y cifras derivadas (D23)                                                                          | X-02, X-04, X-10                                 | Las cifras salen de la API y dicen «al día de hoy»                                    |
| N-202 | P0   | L   | Explorar: buscador, chips de filtro, filtros en la URL, orden, contador de tramo y paginador                                                               | X-02, X-04, X-10; X-05 para el chip de provincia | Recargar o compartir la URL conserva filtros y página                                 |
| N-203 | P0   | L   | Página de proyecto y avance: perfiles con cupo y ocupantes, logros y enlaces (según N-003, D7)                                                             | X-04, X-10                                       | Con búsqueda cerrada o cupo lleno no hay botón: hay un estado en palabras y el motivo |
| N-204 | P0   | M   | Confirmación de postulación (D8)                                                                                                                           | X-03, X-09, X-10                                 | Dice qué se comparte y cuándo; cada 409 muestra su frase                              |
| N-205 | P0   | M   | Mi actividad: estructura con una ruta por sección y Mis postulaciones, con retiro confirmado por diálogo. La sección Mis colaboraciones la construye Tomás | X-02, X-09, X-10                                 | Los contadores salen del mismo dato que la lista (U6)                                 |
| N-206 | P0   | M   | Bandeja: lista que se expande, marca leído al abrir y contador en la cabecera (D29)                                                                        | X-02, X-04, X-09, X-10; X-11 para el contador    | Sin leer y leído no se distinguen solo por color                                      |
| N-207 | P2   | S   | **Hecho.** Backend nuevo: `PATCH` del mensaje admite `leido: false`, con test y Swagger, y el botón «Marcar como no leído» en la bandeja (D29)             | —                                                | PR al backend revisado por Tomás o Bruno                                              |
| N-208 | P0   | S   | Páginas de error (403, 404, red) y pantalla de sesión vencida (D9). El enganche con el manejo global del 401 se hace sobre lo que haya construido Tomás    | X-09, X-10                                       | Cada una dice qué pasó y ofrece un camino de vuelta                                   |
| N-209 | P0   | —   | Revisión de UI de cada PR de pantallas de Tomás y Bruno (D27). Continuo                                                                                    | —                                                | Ningún PR de pantalla se mergea sin la lista completa                                 |

### Paso 3. Cierre

| Id    | Prio | Tam | Ítem                                                                                                                                              | Listo cuando                                                              |
| ----- | ---- | --- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| N-301 | P0   | M   | Justificación escrita de los requerimientos no funcionales: decisiones agrupadas por lineamiento del enunciado, tabla de clics y evidencia medida | Cada lineamiento de la sección 1.1 de los lineamientos tiene su evidencia |
| N-302 | P0   | M   | Repaso de accesibilidad y responsive de toda la app: chequeo automático en todas las rutas, recorrido con teclado, texto al 200 % y WAVE          | Sin bloqueantes; lo que quede, anotado                                    |
| N-303 | P2   | S   | Prueba con lector de pantalla real, Safari y Firefox                                                                                              | Hallazgos anotados y los bloqueantes resueltos                            |
| N-304 | P3   | M   | Prueba con 3 a 5 personas, una tarea por rol. La hace Nico, no un agente                                                                          | Resultados citados en la justificación                                    |

### Paso 4. Extras

| Id    | Prio | Tam | Ítem                                                                                                                                                                                                                                      | Frena                     | Listo cuando                                                                                                                       |
| ----- | ---- | --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| N-401 | P2   | S   | Selector de tema: claro, oscuro o sistema (D16)                                                                                                                                                                                           | —                         | La elección se recuerda y no parpadea al cargar                                                                                    |
| N-402 | P2   | S   | Landing con las cifras del endpoint real, en lugar de las derivadas                                                                                                                                                                       | X-12, N-201               | Llevan período y fuente                                                                                                            |
| N-403 | P2   | M   | Mapa con Leaflet: un marcador por provincia con su cantidad y lista equivalente (D24)                                                                                                                                                     | X-04, X-05, N-201 o N-202 | El mapa no es la única forma de llegar a los proyectos de una provincia                                                            |
| N-404 | P2   | M   | Administración en `/admin`: panel con todos los colectivos y todas las personas colaboradoras registradas, y habilidades con su listado, alta y cambio de nombre (decisión 91). Reemplaza la página provisoria (decisión 62 del registro) | —                         | Una cuenta `ADMIN` ve los tres listados completos, crea una habilidad y le cambia el nombre; las demás cuentas no llegan a la ruta |

## 5. Orden y camino crítico

1. **Ya, sin esperar a nadie:** paso 0 completo y paso 1. Dentro del paso 1 va primero lo que desbloquea a Tomás y Bruno: N-101 a N-108, los módulos N-112 y N-113, y las fichas N-114 y N-115.
2. **Cuando el bloque 0 esté en `dev`:** paso 2, empezando por N-202 y N-203, que son las más grandes y las que definen el resto.
3. **Al final:** paso 3. El paso 4 se intercala solo si el paso 2 está frenado por una dependencia.

Si hay que recortar, salen en este orden: N-304, N-303, N-403, N-402, N-404, N-207, N-401, N-116.

El cliente de API de Bruno (X-10) frena N-200 a N-206 y N-208: sin él no hay pantallas con datos. N-207 y N-209 no lo necesitan.

## 6. Para hablar con el grupo

- **Validar las decisiones ⚠** (D5, D6, D8, D22 y D25): cambian lo acordado en la review.
- **Pedirle a Bruno el filtro por provincia** (X-05) junto con B5.
- **Confirmar con Tomás** que la cascada al finalizar (X-07) y la anónima visible para el dueño (X-08) están en su rama.
- **Avisar que las pantallas con datos de Nico esperan el bloque 0** (D3): ese bloque pasa a ser el camino crítico de toda la entrega.
