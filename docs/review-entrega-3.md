# Review para encarar la Entrega 3

Código a Voluntad · grupo 7 · 12/11/2026 · rama revisada: `feat/etapa-2-endpoints`

## Resumen

- El backend está en buen estado para recibir un frontend: sesión por cookie httpOnly, `/auth/yo`, DTOs, validación con Zod y autorización por dueño. Tiene **un hueco de privacidad** (`GET /api/colaboraciones` público y sin filtro) y cuatro arreglos de contrato que conviene cerrar **antes** de escribir pantallas.
- La maqueta Huerta pasa los chequeos automáticos de accesibilidad, contraste y desborde en claro y oscuro. No tiene bloqueantes. Tiene dos hallazgos altos (pestañas en móvil y el aviso con «Deshacer») y le faltan la mayoría de las pantallas que el enunciado exige: cubre 5 de unas 20.
- El alcance elegido por el grupo supera el mínimo del enunciado en cinco puntos: varios usuarios por colectivo, mapa real, cifras en la landing, mensajes enviados del colectivo y modo oscuro. Sin fecha de entrega confirmada, la review los ordena para que se puedan recortar sin romper lo obligatorio.
- Hay que pedirle a la cátedra la fecha de entrega y cuatro aclaraciones (sección 8).

## 1. Cómo se hizo

| Fuente                                       | Método                                                                          | Límite                                                                                                                                                |
| -------------------------------------------- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Enunciado (PDF de 8 páginas) y docs del repo | Lectura completa                                                                | El PDF no trae fechas ni criterios de evaluación                                                                                                      |
| Backend                                      | Lectura de `src/` y `tests/`; lint y Prettier pasan                             | Los tests HTTP y de integración no se pudieron correr en el entorno de la revisión (no deja abrir puertos): 815 pasaron, el resto quedó sin verificar |
| Maqueta Huerta                               | Chromium a 320, 375, 768 y 1280 px, en claro y oscuro, con interacciones reales | Sin Safari ni Firefox, sin lector de pantalla ni dispositivo táctil                                                                                   |
| Decisiones                                   | Ronda de 16 preguntas respondidas por Nico el 12/11                             | Varias son posición de una persona: falta validarlas con el grupo                                                                                     |

## 2. Qué exige la Entrega 3

Enunciado, páginas 7 y 8. Todo es obligatorio salvo el cupo por perfil, la fecha límite de la búsqueda y NGINX.

**Dominio.** Postulación a un perfil con búsqueda abierta; el colectivo acepta o rechaza; con cupo lleno no se acepta más; la desanotación es permanente y la interfaz debe advertirlo.

**Pantallas mínimas y estado actual**

| #   | Caso de uso                                                     | API                | Maqueta Huerta                                            |
| --- | --------------------------------------------------------------- | ------------------ | --------------------------------------------------------- |
| a   | Registro y edición de organización                              | Existe             | Falta                                                     |
| b   | Registro y edición de colaboradora                              | Existe             | Falta                                                     |
| c   | CRUD de proyectos                                               | Existe, sin DELETE | Falta alta y edición; hay gestión                         |
| d   | Búsqueda de proyectos y de colaboradoras                        | Existe             | Proyectos sí; colaboradoras falta                         |
| e   | Página del proyecto con perfiles, quién ocupa cada rol y avance | Existe             | Boceto, sin ocupantes ni enlaces a repo y producción      |
| f   | Contacto interno con colaboradoras que encajen                  | Existe             | Falta                                                     |
| g   | Listado de mensajes internos                                    | Existe             | Bandeja de la colaboradora                                |
| h   | Postularse, aceptar y rechazar                                  | Existe             | Aceptar y rechazar sí; falta el formulario de postulación |
| i   | Desanotación desde ambos lados                                  | Existe             | Marcada «fuera de alcance»                                |
| j   | Datos de contacto con acceso restringido                        | Existe             | Simulado con un texto                                     |
| —   | Login                                                           | Existe             | Falta                                                     |

**Lineamientos de UI.** Navegación en pocos clics, patrones conocidos, mensajes de error y confirmación, loaders y skeletons, responsive, accesibilidad y componentes reutilizables.

**Entregables.** Pantallas navegables, una **justificación escrita** del cumplimiento de los requerimientos no funcionales y la aplicación desplegada.

**Tecnología.** React, Cypress para E2E, un test de integración en controladores del backend y uno en el frontend. Un único servidor con API, MongoDB en contenedor y el bundle del cliente.

## 3. Decisiones tomadas en esta ronda

| Tema                   | Decisión                                                                                            | Consecuencia                                                                                 |
| ---------------------- | --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Formato                | Este documento y una página publicada                                                               | —                                                                                            |
| Stack del front        | Lo que pide el enunciado más lo necesario, con criterio                                             | Ver recomendación en la sección 6                                                            |
| Cuentas                | Varios usuarios por colectivo; la cuenta dueña los crea                                             | Backend nuevo: alta y listado de usuarios del colectivo, y una pantalla en «Mi organización» |
| Extras de UI           | Modo oscuro, mapa real, landing con cifras, Mis colaboraciones y Equipo                             | Mapa y cifras piden backend nuevo                                                            |
| Acciones irreversibles | Diálogo de confirmación previo, sin «Deshacer»                                                      | Se elimina el aviso con deshacer de la maqueta                                               |
| Navegación interna     | Una ruta por sección                                                                                | Las pestañas pasan a ser URLs enlazables                                                     |
| Voz                    | El dominio dice «colaboradora»; la interfaz se reformula a neutro o usa el género de cada persona   | Revisión de todos los textos; la colaboradora ya tiene pronombres en el modelo               |
| `GET /colaboraciones`  | Solo aceptadas y finalizadas                                                                        | Arreglo chico, con tests                                                                     |
| Contrato de la API     | Sobre paginado único con orden, código estable de error, datos embebidos en los DTOs y seed de demo | Cuatro arreglos previos al front                                                             |
| Mensajes               | Lo del enunciado más los enviados del colectivo y el contador de no leídos                          | Dos endpoints nuevos                                                                         |
| Despliegue             | DigitalOcean con Docker                                                                             | Migrar desde Render y Atlas; la guía ya está escrita                                         |
| Postulación anónima    | El colectivo ve habilidades y presentación, sin nombre ni contacto, hasta aceptar                   | Cambio en el DTO de postulación                                                              |
| Después de una baja    | No puede volver a postularse al mismo proyecto                                                      | `colaboracion.service.js:50` ya bloquea por rechazo y por baja: falta un test que lo fije    |
| Código del front       | Repositorio separado                                                                                | El build se copia a `public/` del backend al desplegar                                       |

Siguen vigentes las decisiones del 1/11: API bajo `/api`, convocatoria a nivel proyecto y baja conservada como colaboración finalizada.

## 4. Backend: hallazgos

Verificado en el código salvo donde se indica.

### Alta

**B1. `GET /api/colaboraciones` expone postulaciones rechazadas.** La ruta no pide sesión (`src/routes/colaboracion.routes.js:49,53`) y el repositorio hace `find()` sin filtrar por estado (`src/repositories/colaboracion.repository.js:19-20`). Devuelve pendientes, rechazadas y canceladas con nombre visible y motivo de baja. El README dice que esas postulaciones quedan entre la persona y el colectivo. No hay test HTTP de este listado. Arreglo decidido: solo aceptadas y finalizadas, en el listado y en el detalle.

### Media

| #   | Hallazgo                                                                                                                                                           | Dónde                                                                                                                                | Efecto en el front                                                |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------- |
| B2  | Dos formas de listado: proyectos y colaboradoras devuelven un sobre paginado; colectivos, postulaciones, mensajes, habilidades y colaboraciones devuelven un array | `colectivo.controller.js:17`, `colaboracion.controller.js:12,38,55`, `mensaje-interno.controller.js:23`, `habilidad.controller.js:8` | Dos maneras de consumir listas; cambiarlo después rompe pantallas |
| B3  | Orden fijo por `_id` ascendente, sin parámetro de orden                                                                                                            | `proyecto.repository.js:46`, `colaboradora.repository.js:20`                                                                         | El catálogo muestra primero lo más viejo                          |
| B4  | Los errores traen solo `status`, `message` y `timestamp`; varios 409 distintos no se distinguen                                                                    | `src/middlewares/error-handler.js:48-52`                                                                                             | El front tendría que decidir por el texto del mensaje             |
| B5  | El proyecto trae `colectivoId` sin nombre; el mensaje trae ids sin título ni colectivo                                                                             | `proyecto.dto.js:29`, `mensaje-interno.dto.js:9-22`                                                                                  | Una consulta extra por tarjeta y por mensaje                      |
| B6  | El registro crea el perfil y después el usuario, sin transacción; un email duplicado en simultáneo sale como 500 y deja un perfil huérfano                         | `auth.service.js:29-38`, `usuario.repository.js:19`                                                                                  | Error 500 en el formulario más usado                              |
| B7  | La seed no crea postulaciones ni colaboraciones                                                                                                                    | `src/seed/index.seed.js:27-34`                                                                                                       | Las pantallas centrales arrancan vacías                           |
| B8  | La colección de Postman no tiene las rutas de postulaciones                                                                                                        | `postman/TP_DSW.postman_collection.json`                                                                                             | Falta la referencia ejecutable del flujo central                  |
| B9  | JWT de una hora sin renovación                                                                                                                                     | `config/auth.js:3`                                                                                                                   | El front debe manejar el 401 a mitad de sesión                    |

### Baja

- `/colaboradoras/:id/mensajes` con un id inválido responde 403 en vez de 400 (`autorizacion.js:45-55`).
- Se puede quitar el último perfil y cargar logros en un proyecto finalizado (`proyecto.service.js:264,283,304`).
- El README dice que 28 archivos no cumplen el formato; hoy cumplen todos (`README.md:823`).
- En la raíz hay un archivo llamado `et --soft HEAD~2` (salida de `git log` commiteada por error) y JSON de ejemplo viejos.
- No hay CI: ni lint ni tests en los PR.
- `npm run lint` falla en esta máquina porque la ruta del repo contiene `https:` y corta el PATH; es del entorno local, no del proyecto.
- Sin límite de intentos en el login (sospecha; probablemente fuera de alcance).

### Lo que está bien

El hash de la contraseña nunca sale, no se expone `__v`, hay chequeos de acceso en postulaciones y mensajes, el SPA tiene fallback y `/api` responde 404 en JSON, las notificaciones externas tienen fallback, Geo responde 503 sin snapshot y `.env.example` está completo.

### Backend nuevo que piden las decisiones

| Necesidad                                                                                       | Origen                               | Tamaño                             |
| ----------------------------------------------------------------------------------------------- | ------------------------------------ | ---------------------------------- |
| Alta y listado de usuarios de un colectivo                                                      | Varios usuarios por colectivo        | M                                  |
| `GET /colectivos/:id/mensajes` (enviados) y contador de no leídos                               | Mensajes                             | S                                  |
| Postulación anónima con habilidades y presentación                                              | Anónimas                             | S                                  |
| Endpoint de cifras para la landing                                                              | Landing con cifras                   | S                                  |
| Coordenadas de la ubicación en el proyecto o el colectivo                                       | Mapa real                            | M; depende de qué dé la API de Geo |
| Enums documentados o servidos (tipos de colectivo, modalidades, pronombres, medios de contacto) | Formularios                          | S                                  |
| Filtro de proyectos por provincia                                                               | Buscador de la landing y de Explorar | S; confirmar si ya existe          |

Pendientes anteriores que siguen abiertos: correcciones 5 (ids de dominio y de Mongo) y 6 (el colectivo guarda solo ids de ubicación) de la review de E2, y los ocho hilos sin responder de esa review.

## 5. Maqueta Huerta: hallazgos

### Medido y en verde

- Sin scroll horizontal entre 320 y 1280 px.
- axe sin problemas serios ni críticos en las 14 combinaciones de página y esquema.
- Contraste de texto de 5,04:1 o más en claro y 5,96:1 o más en oscuro; foco de 3 px visible en todo.
- Diálogos con foco inicial en la opción segura.

### Alta

**U1. Pestañas en móvil.** A 375 px las pestañas se apilan dentro de un contenedor con radio de píldora y parecen una lista (`estilos.css:379-383`). Queda resuelto con la decisión de usar una ruta por sección; en móvil, navegación con scroll horizontal.

**U2. Aviso con «Deshacer».** Roba el foco, no se cierra solo mientras tiene el foco, no tiene Esc ni botón de cerrar y mide 134 px de alto en móvil (`app.js:229-258`). Además promete un envío diferido que la API no tiene. Queda resuelto con la decisión de usar un diálogo de confirmación; el aviso de éxito pasa a ser un toast simple que se cierra solo.

### Media

| #   | Hallazgo                                                                                                                  | Propuesta                                                      |
| --- | ------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| U3  | El botón de la tarjeta se ve igual que la píldora de estado; la barra significa logros en Explorar y cupo en Gestionar    | Estilo propio para estado; dos componentes de barra con rótulo |
| U4  | «Aceptar» usa el mismo color que «Pendiente» (`estilos.css:29,38`)                                                        | Token propio para la acción positiva                           |
| U5  | «Aceptar» deshabilitado sale del orden de Tab y el motivo no se oye                                                       | `aria-disabled` con el motivo visible                          |
| U6  | Contadores que no se actualizan tras aceptar                                                                              | En React salen del estado del servidor                         |
| U7  | Mapa: pines abiertos y cerrados solo difieren por color (1,09:1), no son accesibles por teclado                           | Rehacer con una librería de mapas y una lista equivalente      |
| U8  | Primer pantallazo móvil: cabecera de 204 a 252 px, buscador bajo el pliegue, 530 px de filtros antes del primer resultado | Cabecera compacta y filtros plegables                          |
| U9  | Botón «Aplicar» redundante; los filtros no van a la URL                                                                   | Filtros en la query string                                     |
| U10 | Placeholder en oscuro con 3,42:1                                                                                          | Color de placeholder por token                                 |
| U11 | Textos que prometen lo que no existe («te avisamos antes que a nadie») y datos inconsistentes                             | Revisión de copy junto con el paso a voz neutra                |

### Pantallas y estados que faltan

Obligatorias por el enunciado: login, registro por rol, edición de organización y de colaboradora, alta y edición de proyecto, Mis proyectos, perfiles y cupo, búsqueda de colaboradoras, perfil público de colaboradora, envío de mensaje a una colaboradora, formulario de postulación, Mis colaboraciones con baja, Equipo y contactos con desasociación.

Estados: error de red con reintento, 401 por sesión vencida, 403, 404, validación de formularios, paginación y vacíos de Mis postulaciones y Mensajes.

Agregadas por las decisiones: usuarios del colectivo, mensajes enviados del colectivo, página de avance con enlaces al repo y a producción.

### Qué se lleva a React

Se llevan tal cual los tokens (color, espaciado, radios, sombras, motion), el patrón de foco, el enlace de salto y la lista de componentes: Button, Field, Select, Checkbox, StatusPill, CupoChip, Progress, ProjectCard, Tabs o SectionNav, Disclosure, ConfirmDialog, Toast, EmptyState, LoadingState, Breadcrumbs, PostulanteCard, MessageItem, LogroList.

No se lleva `shared/app.js`: sirve como especificación de comportamiento (foco, anuncios, teclado), no como código. Deuda a limpiar: 27 estilos inline, dos juegos de tokens oscuros duplicados, selectores acoplados al contexto y fuentes de Google remotas (conviene autoalojarlas).

## 6. Frontend: recomendación de stack

El enunciado fija React y Cypress. Para el resto, lo mínimo que se justifica:

| Necesidad                     | Propuesta                                      | Por qué                                                                                                                    |
| ----------------------------- | ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Build                         | Vite                                           | Proxy de `/api` en desarrollo y bundle estático para `public/`                                                             |
| Rutas                         | React Router                                   | Una ruta por sección y rutas privadas por rol                                                                              |
| Datos del servidor            | TanStack Query                                 | Carga, error, reintento e invalidación; resuelve los contadores desactualizados (U6) y los skeletons que pide el enunciado |
| Formularios                   | React Hook Form con Zod                        | Hay al menos siete formularios; Zod ya se usa en el backend                                                                |
| Componentes con foco complejo | Primitivas accesibles solo para diálogo y menú | Evita reimplementar el manejo de foco                                                                                      |
| Estilos                       | CSS propio con los tokens de Huerta            | Ya están definidos y medidos                                                                                               |
| Test de integración           | Vitest con Testing Library                     | Es el que pide el enunciado para el front                                                                                  |
| Mapa                          | Leaflet                                        | Sin clave de API                                                                                                           |

Estado global: no hace falta una librería; alcanza con la sesión en un contexto alimentado por `/auth/yo`.

## 7. Orden de trabajo propuesto

Sin fecha confirmada, el orden va por riesgo. Cada bloque se puede entregar sin el siguiente.

**Bloque 0. Contrato del backend (antes de cualquier pantalla)**

1. Cerrar `GET /colaboraciones` con tests (B1).
2. Sobre paginado único y parámetro de orden (B2, B3).
3. Código estable en los errores, documentado en Swagger (B4).
4. Datos embebidos en los DTOs de proyecto y mensaje (B5).
5. Registro que traduce el email duplicado a 409 y no deja huérfanos (B6).
6. Seed de demo con todos los estados y un usuario por rol (B7).
7. Postman al día y CI con lint, formato y tests (B8).

**Bloque 1. Base del front**

Repositorio, Vite, tokens y componentes base, sesión, rutas privadas, manejo global de 401, 403, 404 y error de red.

**Bloque 2. Mínimo obligatorio**

Login y registro por rol; Explorar y página de proyecto; postulación; Mi actividad; Mis proyectos, alta y edición, perfiles y cupo; postulaciones recibidas; Equipo con desasociación; Mis colaboraciones con baja; búsqueda de colaboradoras y envío de mensaje; bandeja; contacto restringido.

**Bloque 3. Entregables de cierre**

Un test de integración en el front y uno en controladores, Cypress del flujo postularse y aceptar, despliegue en DigitalOcean y la justificación escrita de los requerimientos no funcionales.

**Bloque 4. Extras, en este orden**

Modo oscuro (casi gratis con los tokens), mensajes enviados del colectivo, cifras en la landing, varios usuarios por colectivo, mapa real.

El mapa y los usuarios múltiples son los dos extras más caros y ninguno es obligatorio. Si la fecha aprieta, son los primeros en salir.

### División de trabajo sugerida

Nico lleva el diseño y las pantallas. Tomás y Bruno se reparten el backend por área, siguiendo lo que cada uno ya tocó, y después toman las pantallas pegadas a su parte. Es una propuesta para discutir.

| Bloque                | Nico                                                                                             | Tomás                                                                                                                                         | Bruno                                                                                                            |
| --------------------- | ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| 0. Contrato           | Segunda iteración de la maqueta: pantallas faltantes, U1 a U11 y textos en voz neutra            | Cerrar `GET /colaboraciones`, registro robusto, postulación anónima con perfil, test de no re-postulación                                     | Sobre paginado y orden, código de error, datos embebidos en DTOs, seed de demo, Postman y CI                     |
| 1. Base del front     | Repo, Vite, tokens, componentes base, layout y navegación por rutas                              | Sesión en el front: login, `/auth/yo`, rutas privadas por rol y manejo del 401                                                                | Cliente de API, manejo global de errores con el código nuevo, proxy y build hacia `public/`                      |
| 2. Mínimo obligatorio | Landing, Explorar, página de proyecto y avance, formulario de postulación, Mi actividad, bandeja | Registro y edición de organización y de colaboradora, postulaciones recibidas, Equipo y contactos, bajas de ambos lados, contacto restringido | Mis proyectos, alta y edición de proyecto, perfiles y cupo, logros, búsqueda de colaboradoras y envío de mensaje |
| 3. Cierre             | Justificación de los requerimientos no funcionales y repaso de accesibilidad y responsive        | Test de integración del front y Cypress del flujo postularse y aceptar                                                                        | Despliegue en DigitalOcean y test de integración en controladores                                                |
| 4. Extras             | Modo oscuro, landing con cifras (pantalla), mapa (pantalla)                                      | Varios usuarios por colectivo, mensajes enviados y contador de no leídos                                                                      | Endpoint de cifras y coordenadas para el mapa                                                                    |

Para evitar bloqueos:

- El bloque 0 de Tomás y Bruno corre en paralelo con la maqueta de Nico.
- Nico publica los componentes base antes de que arranquen las pantallas de los otros dos.
- Cada pantalla de Tomás y Bruno pasa por una revisión de UI de Nico; cada cambio de contrato, por una revisión del otro de backend.

Riesgo: Nico concentra el diseño de unas 20 pantallas y la base del front. Si se atrasa, Tomás y Bruno maquetan sus pantallas con los componentes base y Nico las pule después.

## 8. Preguntas para la cátedra

1. Fecha de la Entrega 3.
2. ¿La búsqueda abierta se indica por proyecto o por perfil? El enunciado pide mostrar «en búsqueda abierta o no» por perfil y el grupo la modeló por proyecto.
3. «Datos de contacto de un perfil»: ¿del perfil requerido o de la colaboradora? ¿Qué colectivo tiene acceso?
4. ¿«Permanente» admite conservar la colaboración como finalizada, o esperan un borrado?
5. ¿Alcanza con los tests HTTP actuales como «test de integración en controladores»?
6. Qué esperan en la corrección 5 de E2 (ids de dominio y de Mongo).

## 9. Pendientes del grupo

- Validar entre todos las decisiones de la sección 3; varias cambian trabajo de otras personas.
- Segunda iteración de la maqueta con las pantallas faltantes y los hallazgos U1 a U11.
- Definir cómo se elige el género en los textos: pronombres del perfil o redacción neutra en todos lados.
- Actualizar `checklist-e2-e3.md` e `informe-estado-e2-y-preparacion-e3.md`, que son del 1/11 y dan por pendientes cosas ya hechas.
- Responder los ocho hilos abiertos de la review de E2.
