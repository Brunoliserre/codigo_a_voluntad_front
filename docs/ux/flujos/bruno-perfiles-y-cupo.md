# Ficha: Perfiles, cupo y búsqueda

Ficha corta (D25) · ítem N-115 del [backlog](../../backlog-nico.md) · la construye Bruno · 14/11/2026

Ruta: `/mis-proyectos/:id/perfiles` («Perfiles y búsquedas», una sección de la gestión del proyecto). Backend verificado en `origin/dev` (`1b0ddeb`).

## 1. Para quién y para qué

- **Quién:** la cuenta del colectivo dueño del proyecto.
- **Para qué:** abrir o cerrar la búsqueda, ajustar el cupo de cada perfil, agregar un perfil nuevo, corregir uno o quitar uno que nadie usó.
- **Cuándo:** casi siempre después de ver las postulaciones: «se llenó Back-end, quiero un lugar más» o «ya tenemos equipo, cierro la búsqueda».

## 2. Patrón

- _Variantes de un producto con su stock_ (lineamientos, sección 2): cada perfil es una variante y el cupo es su stock. La búsqueda es el «publicado o pausado» de la ficha.
- El alta y la edición de un perfil son un formulario corto en la misma página (Disclosure que se abre en el lugar), no un diálogo: tiene demasiados campos para uno (regla «qué ventana usar», lineamientos, sección 3).
- **Componentes:** SectionNav de la gestión (decisión 6), Breadcrumbs, StatusPill, CupoPerfil (barra de segmentos, decisión 25), CupoChip, Disclosure, Field, Select, Checkbox, Button, ConfirmDialog, Toast, Banner, Skeleton, ErrorPage.

## 3. Endpoints

| Uso                         | Método y ruta                                  | Manda                                                                                                                            | Devuelve                                                                                                                                        |
| --------------------------- | ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Cargar el proyecto          | `GET /api/proyectos/:id`                       | —                                                                                                                                | Proyecto con `perfiles`, `busquedaAbierta`, `busquedaHasta`, `aceptaPostulaciones` y `colaboraciones` (aceptadas y finalizadas, con `perfilId`) |
| Postulaciones por perfil    | `GET /api/proyectos/:id/postulaciones`         | Cookie (solo el dueño)                                                                                                           | Array (sobre paginado cuando entre X-02). Sirve para saber si un perfil tiene postulaciones                                                     |
| Habilidades                 | `GET /api/habilidades`                         | —                                                                                                                                | Array de habilidades                                                                                                                            |
| Abrir o cerrar la búsqueda  | `PATCH /api/proyectos/:id`                     | `{ busquedaAbierta, busquedaHasta? }` (`busquedaHasta: null` deja la búsqueda sin fecha)                                         | 200 con el proyecto                                                                                                                             |
| Agregar un perfil           | `POST /api/proyectos/:id/perfiles`             | El mismo perfil del alta: `{ descripcion, compromiso, modalidades, habilidadesRequeridasIds, habilidadesOpcionalesIds?, cupo? }` | 201 con el perfil                                                                                                                               |
| Cambiar un perfil o su cupo | `PATCH /api/proyectos/:id/perfiles/:perfilId`  | Solo lo que cambió. `cupo: null` quita el límite                                                                                 | 200 con el perfil                                                                                                                               |
| Quitar un perfil            | `DELETE /api/proyectos/:id/perfiles/:perfilId` | —                                                                                                                                | 204                                                                                                                                             |

- **Lugares ocupados** de un perfil: las `colaboraciones` del proyecto con `estado: ACEPTADA` y ese `perfilId`. Las `FINALIZADA` ya no ocupan lugar.
- **Hoy la API tiene la búsqueda por proyecto.** La pantalla final la muestra por perfil (decisión 37, dependencia nueva para Bruno); hasta entonces, el bloque «Búsqueda» va arriba y vale para todos los perfiles. Cerrarla no toca las postulaciones pendientes: se pueden seguir aceptando (`colaboracion.service.js`, `aceptar` no mira la búsqueda).
- **Errores que puede dar** (código según `origin/feat/codigo-de-error`, sin mergear, X-03): `CUPO_MENOR_QUE_ACEPTADAS` (409), `PERFIL_CON_COLABORACIONES` (409), `PROYECTO_FINALIZADO` (409), `FECHA_DE_CIERRE_VENCIDA` (422, solo el `PATCH` del proyecto), `DATOS_INVALIDOS` (400; una habilidad que no existe también da este código, sin `errores[]`, y se muestra «Una de las habilidades elegidas ya no existe. Volvé a elegirlas.»), `SIN_PERMISO` (403), `NO_ENCONTRADO` (404). El proyecto cambiado por otro pedido (`ProyectoModificadoError`, 409) entró a `dev` después de esa rama y **no tiene código**: al mergearla, `AppError` exige uno y hay que asignárselo (por ejemplo `PROYECTO_MODIFICADO`). Es para Bruno. Hoy ningún error trae `codigo` (X-03 abierto). Regla común a todas las fichas: **sin `codigo`, el 409 muestra `FRASES.CONFLICTO_SIN_CODIGO` y se vuelven a pedir los datos**; con `codigo`, la frase de ese código.
- **Dependencias:** X-02 abierto (postulaciones en array), X-03 abierto, X-06 resuelto en `dev` (la seed tiene un perfil sin cupo con una aceptada y una pendiente).

## 4. Recorrido

1. Mis proyectos → tarjeta del proyecto → SectionNav «Perfiles y búsquedas».
2. **Cerrar la búsqueda:** «Cerrar la búsqueda» → toast. Es reversible: no lleva diálogo.
3. **Abrir la búsqueda:** «Abrir la búsqueda», con una fecha de cierre opcional → toast. Si el campo de fecha queda vacío, el front manda `busquedaHasta: null` explícito: el backend conserva la fecha anterior si no se manda, y si esa fecha ya pasó responde 422 `FECHA_DE_CIERRE_VENCIDA`. Con una fecha vieja cargada, el campo se muestra vacío y pide una nueva.
4. **Cambiar el cupo:** en el perfil, «Cambiar el cupo» abre un campo en el lugar → «Guardar cupo» → toast.
5. **Agregar un perfil:** «Agregar un perfil» abre el formulario al final de la lista → «Agregar perfil» → toast; el perfil nuevo queda en la lista.
6. **Editar un perfil:** «Editar el perfil ‹nombre›» abre el mismo formulario con los valores → «Guardar cambios» → toast.
7. **Quitar un perfil:** «Quitar el perfil ‹nombre›» → ConfirmDialog → «Quitar el perfil» → toast.

Desvíos: Esc o «Cancelar» cierran el formulario en el lugar y devuelven el foco al botón que lo abrió (si cambió algo, se pregunta «¿Descartar los cambios?»). Sesión vencida: `/sesion-vencida`, login y vuelta con lo escrito (D9). Proyecto de otro colectivo: `GET /proyectos/:id` es público, así que el front compara el `colectivoId` del proyecto con el de `GET /auth/yo` al cargar y muestra «Sin permiso»; el 403 de los `PATCH` queda como red de seguridad. Proyecto finalizado: la sección es de solo lectura.

## 5. Estados

Los errores de la API y de la red usan las frases de `src/lib/errores.js`, citadas por su clave. Lo que la ficha agrega y no está en ese módulo va marcado como **propuesta**.

| Estado        | Texto                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Con datos     | Bloque «Búsqueda»: StatusPill «Búsqueda abierta» y «Recibe postulaciones hasta el 30 de noviembre de 2026» (o «Sin fecha de cierre»); con la fecha vencida, «Búsqueda cerrada» y «La fecha de cierre pasó el 10 de noviembre de 2026». Cada perfil: nombre, «6 horas por semana · Gratuita», habilidades requeridas y opcionales, CupoPerfil con «1 de 2 lugares ocupados · 1 libre» (o «Sin límite de lugares · 3 personas en el equipo») |
| Cupo completo | «Cupo completo (2 de 2)». Nota: «Para aceptar a alguien más, ampliá el cupo o desasociá a alguien en Equipo y contactos.» (la maqueta dice «ampliá el cupo en Perfiles y búsquedas»; acá se omite porque ya se está en esa sección)                                                                                                                                                                                                        |
| Vacío         | No pasa: el alta exige un perfil. Si el backend lo dejara sin perfiles: «Este proyecto no tiene perfiles. Agregá uno para recibir postulaciones.» · «Agregar un perfil»                                                                                                                                                                                                                                                                    |
| Cargando      | Skeleton de la búsqueda y de 2 perfiles, con `aria-busy`. Al guardar, el botón dice «Guardando…» («Cerrando la búsqueda…», «Quitando el perfil…»)                                                                                                                                                                                                                                                                                          |
| Validación    | Las frases del alta ([ficha de Mis proyectos](bruno-mis-proyectos.md#5-estados)). Cupo menor que los ocupados, antes de enviar: «El cupo no puede ser menor que las 2 personas que ya aceptaste en este perfil.» Fecha pasada: «La fecha de cierre tiene que ser hoy o después.»                                                                                                                                                           |
| Error de red  | Banner con el título «No pudimos cargar los perfiles» (propuesta) y `FRASES.RED` · «Reintentar». Al guardar, dentro del formulario o del diálogo: «No pudimos guardar el cambio.» (propuesta), `FRASES.RED` y «Lo que escribiste sigue acá.» (propuesta)                                                                                                                                                                                   |
| Sin permiso   | ErrorPage con `titulo` «Este proyecto es de otro colectivo» · «Volver a Mis proyectos» (sale de comparar el `colectivoId` al cargar). El 403 de una escritura: `FRASES.SIN_PERMISO`                                                                                                                                                                                                                                                        |
| No existe     | ErrorPage 404: «No encontramos este proyecto» · «Volver a Mis proyectos». Un perfil que ya no está (404 en el `PATCH`): «Este perfil ya no existe. Volvé a cargar la página.»                                                                                                                                                                                                                                                              |
| 409 y 422     | Sin código (hoy, y el de proyecto cambiado también después de mergear la rama): `FRASES.CONFLICTO_SIN_CODIGO` · «Volver a cargar». Con código: `FRASES_POR_CODIGO.CUPO_MENOR_QUE_ACEPTADAS`, más (propuesta) «Para bajarlo, primero desasociá a alguien en Equipo y contactos.» · `FRASES_POR_CODIGO.PERFIL_CON_COLABORACIONES` · `FRASES_POR_CODIGO.PROYECTO_FINALIZADO` · `FRASES_POR_CODIGO.FECHA_DE_CIERRE_VENCIDA`                    |
| Éxito         | Toasts: «Cerraste la búsqueda. Ya no se reciben postulaciones nuevas; las pendientes siguen esperando tu respuesta.» · «Abriste la búsqueda. El proyecto recibe postulaciones.» · «El perfil ‹nombre› ahora tiene 3 lugares.» (o «… ahora no tiene límite de lugares.») · «Agregaste el perfil ‹nombre›.» · «Guardaste los cambios del perfil ‹nombre›.» · «Quitaste el perfil ‹nombre›.»                                                  |
| Deshabilitado | «Quitar el perfil ‹nombre›» con `aria-disabled` si el perfil recibió alguna postulación: «Este perfil ya recibió postulaciones: no se puede quitar.» Con un solo perfil: «Un proyecto necesita al menos un perfil.» (regla del front; el backend lo permite). Proyecto finalizado: sin botones de cambio y Banner «Este proyecto está finalizado. Sus perfiles quedan como estaban.»                                                       |
| Diálogo       | ConfirmDialog «¿Quitar el perfil ‹nombre›?» · «Deja de aparecer en la página del proyecto. No se puede deshacer.» · «Cancelar» (foco inicial) · «Quitar el perfil»                                                                                                                                                                                                                                                                         |

## 6. Accesibilidad

- **SectionNav:** enlaces reales con `aria-current="page"` en «Perfiles y búsquedas».
- **Perfiles:** cada uno es un `section` con su `h3` (el nombre). Los botones nombran el perfil: «Cambiar el cupo de Back-end», nunca un «Editar» suelto.
- **CupoPerfil:** el valor está en texto («1 de 2 lugares ocupados»); los segmentos son decorativos (`aria-hidden`). «Cupo completo» va en palabras, no solo con el color de los segmentos.
- **Formulario en el lugar:** al abrirse, el foco va a su primer campo; al cerrarse (guardar, Cancelar o Esc), vuelve al botón que lo abrió. Errores junto al campo con `aria-describedby`.
- **ConfirmDialog:** foco inicial en «Cancelar», Esc cierra, tocar afuera no. Si falla el envío, el error queda dentro del diálogo.
- **Avisos:** toasts con `aria-live="polite"`, sin robar el foco. Botones con `aria-disabled` y el motivo enlazado: siguen en el orden de Tab.
- Controles de 44×44 px o más; las fechas con `<input type="date">` y etiqueta visible. Se respeta `prefers-reduced-motion` al abrir el Disclosure.

## Dudas de diseño

1. **Cupo en el lugar o en el formulario del perfil.** Esta ficha deja «Cambiar el cupo» como un atajo aparte, porque es lo que más se toca. Hay que ver en un boceto si dos botones por perfil («Cambiar el cupo» y «Editar el perfil») entran a 320 px sin apilarse mal.
2. **Búsqueda por perfil (decidido el 14/11, decisión 37).** El enunciado pide la búsqueda abierta por perfil y la API la tiene por proyecto: es una dependencia nueva para Bruno (`busquedaAbierta` y `busquedaHasta` en cada perfil). La pantalla final muestra el bloque «Búsqueda» dentro de cada perfil, con su «Abrir la búsqueda» o «Cerrar la búsqueda». Mientras el backend no lo tenga, se usa la búsqueda del proyecto y el bloque queda arriba, para todos los perfiles.
