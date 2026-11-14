# Ficha de flujo: postulaciones recibidas

Código a Voluntad · grupo 7 · 14/11/2026 · ficha corta (D25) · ítem N-114 del [backlog](../../backlog-nico.md) · la construye Tomás

Ruta: `/mis-proyectos/:id/postulaciones`, la sección de entrada de cada proyecto (`/mis-proyectos/:id` redirige acá, D28). Tareas 16 y 17 del [mapa del sitio](../mapa-sitio.md#colectivo): aceptar en 2 clics y rechazar en 3. Backend verificado en `origin/dev` (`1b0ddeb`).

## 1. Para quién y para qué

Quien administra el colectivo dueño del proyecto. Escritorio sobre todo; en el celular, una tarjeta por fila. Quiere resolver las pendientes: aceptar hasta completar el cupo de cada perfil y rechazar las que no encajan. La evaluación es a ciegas: ve habilidades y presentación, y sabe quién es recién al aceptar.

## 2. Patrón

Gestión de pedidos (lineamientos, sección 2): lista agrupada por perfil, filtro por estado, aceptar y rechazar en cada tarjeta y el cupo siempre visible. Aceptar es directo; rechazar pide confirmación (decisión 12).

Componentes: PostulanteCard, CupoPerfil, StatusPill, Button, ConfirmDialog, Toast, Banner, EmptyState, Skeleton, ErrorPage, Breadcrumbs y chips de filtro. Layout: SectionNav de las secciones del proyecto (Postulaciones · Perfiles y búsquedas · Equipo y contactos · Avance y logros · Editar), con el contador de pendientes.

## 3. Endpoints

| Método y ruta                                       | Manda                                                | Devuelve                                                                                                                                                                                                                   |
| --------------------------------------------------- | ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /proyectos/:id`                                | —                                                    | El proyecto: `titulo`, `estado`, `perfiles` con `cupo` (`null` es sin límite) y `colaboraciones` aceptadas y finalizadas, de donde sale cuántos lugares ocupa cada perfil                                                  |
| `GET /proyectos/:id/postulaciones`                  | —                                                    | Lista sin paginar (X-02) de `{ id, estado, fechaPostulacion, fechaInicio, fechaFin, anonima, perfil: { id, descripcion }, colaboradora, postulante: { habilidades, presentacion } }`. 400, 401, 403 si no es el dueño, 404 |
| `PATCH /proyectos/:id/postulaciones/:postulacionId` | `{ estado: 'ACEPTADA' }` o `{ estado: 'RECHAZADA' }` | 200 la postulación; si se aceptó, ya trae `colaboradora: { id, nombreVisible }`. 404 si no es de este proyecto. 409, abajo                                                                                                 |
| `GET /colaboradoras/:id/contacto`                   | —                                                    | El contacto de una aceptada, con el id de `colaboradora`. Ver la [ficha de contacto](tomas-contacto-restringido.md)                                                                                                        |

- **409, tres causas que hoy solo se distinguen por el texto** (X-03): cupo completo; la postulación ya no está pendiente (la persona la retiró o se resolvió en otra pestaña); proyecto finalizado. Hasta X-03, el front muestra la frase general del 409 y vuelve a pedir la lista; con X-03, la frase de cada una (abajo).
- **`colaboradora` es `null` hasta aceptar, sea anónima o no.** Ya aceptada, viene con nombre aunque sea anónima: **X-08 está resuelto** (`Colaboracion#revelaIdentidadAlColectivo`, y `anonima` solo oculta en lo público).
- **Hueco sin X asignado, contra D6.** D6 pide el nombre con enlace al perfil público antes de aceptar en las no anónimas. El backend no lo manda (`colaboracion.dto.js`, `desdeParaElColectivo`). Mientras no cambie, la tarjeta de una pendiente no anónima dice «Postulación N». Lo decide Nico con Tomás.
- **X-07 está resuelto** (PR #45, `2e7f6ca`): al finalizar el proyecto, las pendientes pasan a CANCELADA con `bajaPor: 'CIERRE_DEL_PROYECTO'`.
- Rechazar es permanente: la persona no puede volver a postularse a ningún perfil del proyecto. Retirar (CANCELADA) no lo impide.

## 4. Recorrido con desvíos

1. Desde Mis proyectos toca el proyecto y llega a Postulaciones.
2. Ve un grupo por perfil: título, CupoPerfil («1 de 2 lugares ocupados · 1 libre») y sus postulaciones. Arriba, las pendientes por orden de llegada; debajo, «En el equipo». El chip «Estado» filtra (`?estado=pendiente`, por defecto; también aceptada, rechazada, retirada o todas).
3. **Aceptar:** toca «Aceptar» en una pendiente. Con 200, la tarjeta pasa a «En el equipo» con el nombre, sube el cupo y aparece el contacto. Sale el toast.
4. **Rechazar:** toca «Rechazar» y se abre el ConfirmDialog. Confirma con «Rechazar postulación». Con 200 se cierra, la tarjeta pasa a «Rechazada» y sale el toast.

- Con el cupo completo, «Aceptar» queda con `aria-disabled` y la nota del motivo. Rechazar sigue disponible.
- Proyecto finalizado: sin botones, con un Banner arriba. Las que se cerraron con el proyecto dicen «Cerrada al finalizar el proyecto».
- Un 409 al aceptar: se vuelve a pedir la lista y, cuando llega, un Banner arriba de ella dice qué pasó. Al rechazar, el error va dentro del diálogo (regla del ConfirmDialog), sin «Rechazar postulación» y con «Volver a la lista», que lo cierra y la vuelve a pedir.
- Un fallo de red en el diálogo deja el diálogo abierto con el error adentro.
- Otro colectivo que abre la URL: 403. Un id que no existe: 404.

## 5. Estados

| Estado             | Texto                                                                                                                                                                                                                                                                                                                                |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Con datos          | `<h2>` «Postulaciones recibidas». Bajada: «Ves las habilidades y la presentación de cada postulación. El nombre y el contacto, recién al aceptarla. Rechazar pide confirmación, porque no se puede deshacer.» Tarjeta: «Postulación N» o «Postulación anónima N», habilidades, «enviada el 3 de noviembre de 2026» y la presentación |
| Vacío              | EmptyState: «Todavía no hay postulaciones. Cuando alguien se postule a un perfil, aparece acá.» Acción: «Ver perfiles y búsquedas». Con un filtro sin resultados: «No hay postulaciones en este estado.» y «Ver todas»                                                                                                               |
| Cargando           | Skeleton de un grupo con dos tarjetas, con `aria-busy` en la lista. Botón ocupado: «Aceptando…» o «Rechazando…»                                                                                                                                                                                                                      |
| Error de red       | Banner: «No pudimos cargar las postulaciones. Revisá la conexión y probá de nuevo.» Botón «Reintentar»                                                                                                                                                                                                                               |
| Corte al resolver  | En la tarjeta o el diálogo: «No sabemos si se guardó. Se cortó la conexión. Volvé a cargar la lista para ver en qué estado quedó.» Botón «Volver a cargar la lista»                                                                                                                                                                  |
| Sin permiso (403)  | ErrorPage: «Este proyecto es de otro colectivo. Solo su colectivo ve sus postulaciones.» Enlace «Ir a Mis proyectos»                                                                                                                                                                                                                 |
| No existe (404)    | ErrorPage: «No encontramos este proyecto. Puede que el enlace esté mal.» Enlace «Ir a Mis proyectos»                                                                                                                                                                                                                                 |
| Validación         | No aplica: no hay campos                                                                                                                                                                                                                                                                                                             |
| Diálogo de rechazo | «¿Rechazar esta postulación?» «No se puede deshacer: la persona no va a poder volver a postularse a este proyecto.» Botones «No rechazar» (foco inicial) y «Rechazar postulación»                                                                                                                                                    |
| Éxito              | Aceptar: «Aceptaste a ‹nombre› en ‹perfil›. Ahora ves su contacto.» Rechazar: «Rechazaste la postulación N a ‹perfil›. La persona lo ve en su actividad.»                                                                                                                                                                            |
| Deshabilitado      | Cupo completo: «Cupo completo (2 de 2). Para aceptar a alguien más, ampliá el cupo en Perfiles y búsquedas o desasociá a alguien en Equipo y contactos.» Proyecto finalizado, Banner: «Este proyecto está finalizado. Ya no se aceptan ni se rechazan postulaciones.»                                                                |
| 409 (general, hoy) | Banner, con la lista ya recargada: «No pudimos aceptarla: la postulación cambió mientras tanto. La lista muestra su estado actual.» En el diálogo: «No pudimos rechazarla: la postulación cambió mientras tanto.»                                                                                                                    |
| 409 (con X-03)     | Cupo: «El perfil completó su cupo mientras tanto.» No pendiente: «Esta postulación ya no está pendiente: la persona la retiró o ya se resolvió.» Finalizado: «El proyecto se finalizó y ya no admite cambios.»                                                                                                                       |

Rótulos de StatusPill, del módulo de enums (N-112): Pendiente, Aceptada, Rechazada, Retirada (CANCELADA), Dada de baja (FINALIZADA) y Cerrada al finalizar el proyecto (CANCELADA con `bajaPor: 'CIERRE_DEL_PROYECTO'`).

## 6. Accesibilidad

- Cada perfil es una `<section>` con su `<h3>`. Las postulaciones van en una `<ul>`, y cada PostulanteCard es un `<li>` con un `<article>` adentro.
- Nombre accesible completo en los botones, con la parte visible al principio: «Aceptar la postulación N a Back-end», «Rechazar la postulación anónima 2 a Diseño UX/UI».
- Al aceptar, la tarjeta se mueve: el foco va al título de la tarjeta en «En el equipo», que tiene `tabindex="-1"`. Al rechazar, al volver del diálogo el foco va a la tarjeta siguiente o, si no hay, al título del grupo.
- El toast es `aria-live="polite"` y no roba el foco. El cambio de cupo se anuncia en el mismo toast, no en una segunda región.
- «Aceptar» deshabilitado sigue en el orden de Tab y su nota está enlazada con `aria-describedby` (U5).
- El estado de cada tarjeta va en palabras (StatusPill), nunca solo en color. El contador de pendientes de SectionNav sale de la misma lista (U6).
- El chip de filtro escribe la query string y anuncia «Mostrando 3 postulaciones pendientes» en una región `polite`.

## Dudas de diseño

- **El nombre antes de aceptar (D6 contra el backend).** Con el backend de hoy, todas las pendientes son «Postulación N» y la marca «anónima» solo se distingue por la palabra. ¿Se pide el cambio al backend o se ajusta D6? También afecta la confirmación de postulación de Nico (N-204): «El colectivo ve tus habilidades y tu nombre» hoy no es cierto.
- **Numeración.** Con todas las pendientes sin nombre, ¿«Postulación N» y «Postulación anónima N» comparten la numeración por perfil, o cada una lleva la suya?
- **Filtro o grupos.** ¿El chip de estado alcanza o conviene una pestaña por estado dentro de cada perfil? Hace falta un boceto a 375 px con tres perfiles.
