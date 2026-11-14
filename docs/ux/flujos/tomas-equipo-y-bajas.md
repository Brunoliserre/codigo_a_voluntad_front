# Ficha de flujo: Equipo y bajas de ambos lados

Código a Voluntad · grupo 7 · 14/11/2026 · ficha corta (D25) · ítem N-114 del [backlog](../../backlog-nico.md) · la construye Tomás

Dos pantallas con la misma acción vista desde cada lado: **Equipo y contactos** del colectivo (`/mis-proyectos/:id/equipo`) y **Mis colaboraciones** de quien colabora (`/mi-actividad/colaboraciones`, sección de Mi actividad, N-205). Tareas 12, 21 y 22 del [mapa del sitio](../mapa-sitio.md#clics-por-tarea). Backend verificado en `origin/dev` (`1b0ddeb`).

## 1. Para quién y para qué

- **Colectivo:** ve quién ocupa cada perfil, con su contacto para coordinar, y puede desasociar a alguien del proyecto. Escritorio sobre todo.
- **Persona que colabora:** ve los proyectos de los que forma parte o formó, y puede darse de baja. Celular sobre todo.
- La baja es **permanente** y el enunciado pide que la interfaz lo advierta: diálogo previo, sin «Deshacer» (lineamientos 1.2).

## 2. Patrón

Pedido con «cancelar» (lineamientos, sección 2): la lista con el estado en palabras y la acción destructiva aparte, con diálogo. Del lado del colectivo, el equipo se agrupa por perfil, como las postulaciones.

Componentes: StatusPill, CupoPerfil, Button (variante peligro para la baja), ConfirmDialog, Field (motivo, `<textarea>`), Toast, Banner, EmptyState, Skeleton, ErrorPage y Breadcrumbs. Layout: SectionNav del proyecto (colectivo) o de Mi actividad (quien colabora).

## 3. Endpoints

| Método y ruta                                             | Manda                               | Devuelve                                                                                                                                                                           |
| --------------------------------------------------------- | ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /proyectos/:id` y `GET /proyectos/:id/postulaciones` | —                                   | Los mismos de [postulaciones recibidas](tomas-postulaciones-recibidas.md#3-endpoints). El equipo son las ACEPTADA; «Participaron» son las FINALIZADA. Las dos traen `colaboradora` |
| `GET /colaboradoras/:id/contacto`                         | —                                   | El contacto de cada ACEPTADA mientras el proyecto está activo. Ver la [ficha de contacto](tomas-contacto-restringido.md)                                                           |
| `PATCH /proyectos/:id/postulaciones/:postulacionId`       | `{ estado: 'FINALIZADA', motivo? }` | 200 la colaboración dada de baja (`bajaPor: 'COLECTIVO'`). 404 si no es del proyecto o ya no tiene nada en pie. 409, abajo                                                         |
| `GET /colaboradoras/:id/postulaciones`                    | —                                   | Todas las de la persona, sin paginar (X-02). Mis colaboraciones muestra las ACEPTADA y FINALIZADA. 401, 403 si no es la de la sesión                                               |
| `PATCH /colaboradoras/:id/postulaciones/:postulacionId`   | `{ estado: 'FINALIZADA', motivo? }` | 200 la colaboración dada de baja (`bajaPor: 'COLABORADORA'`). 404 si no es suya. 409, abajo                                                                                        |

- **Qué hace la baja** (`colaboracion.service.js`, `desanotar`): alcanza a **todo lo que la persona tiene en pie en el proyecto**. Las aceptadas pasan a FINALIZADA y las pendientes a otros perfiles, a CANCELADA. Libera el lugar del cupo y corta el acceso al contacto. Después, la persona no puede volver a postularse a ese proyecto.
- **El motivo** es opcional. Lo ve la otra parte (`motivoBaja` en las dos vistas) y no sale en lo público (`desdePublica` lo borra).
- **409, tres causas** que hoy solo se distinguen por el texto (X-03): ya no está aceptada (la otra parte dio la baja antes); el proyecto está finalizado; las colaboraciones cambiaron mientras tanto. Hasta X-03, frase general y se vuelve a pedir la lista.
- **X-07 resuelto** (PR #45): al finalizar el proyecto, las aceptadas pasan a FINALIZADA con `bajaPor: 'CIERRE_DEL_PROYECTO'`. Ya no hay baja posible y se pierde el acceso al contacto.
- **X-01 resuelto:** `GET /colaboraciones` devuelve solo ACEPTADA y FINALIZADA. Estas pantallas no lo usan.
- No hay endpoint para que la persona vea el contacto del colectivo: Mis colaboraciones no lo ofrece.

## 4. Recorrido con desvíos

**Colectivo: desasociar a alguien**

1. Mis proyectos → el proyecto → «Equipo y contactos».
2. Ve un grupo por perfil con CupoPerfil y, en cada integrante, nombre, «En el equipo desde el ‹fecha›», su contacto y «Desasociar a ‹nombre›». Debajo, «Participaron», sin contacto ni botón.
3. Toca «Desasociar a ‹nombre›» y se abre el ConfirmDialog, con el motivo opcional.
4. Confirma. Con 200 se cierra, la persona pasa a «Participaron», el cupo baja y sale el toast.

**Persona: darse de baja**

1. Mi actividad → «Mis colaboraciones».
2. Ve cada proyecto con el perfil, «En el equipo desde el ‹fecha›» y «Dar de baja mi colaboración en ‹proyecto›». Las terminadas, debajo, con quién dio la baja y cuándo.
3. Toca el botón y se abre el ConfirmDialog, con el motivo opcional.
4. Confirma. Con 200 se cierra, el proyecto pasa a las terminadas y sale el toast.

**Desvíos de los dos lados**

- «Seguir en el equipo» o Esc cierran el diálogo sin cambios. Tocar afuera no lo cierra.
- Error de red o 409 al confirmar: el error va dentro del diálogo. Con 409, el diálogo pierde el botón de baja, ofrece «Volver a la lista» y la lista se vuelve a pedir.
- Proyecto finalizado: sin botones de baja, con la nota del estado.
- 403 o 404 de la pantalla: ErrorPage con un camino de vuelta.

## 5. Estados

| Estado                | Texto                                                                                                                                                                                                                                                                                                                                                                                             |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Con datos (colectivo) | `<h2>` «Equipo y contactos». Bajada: «Quién ocupa cada perfil y su contacto para coordinar. El contacto se ve mientras la persona está en el equipo y el proyecto sigue activo.»                                                                                                                                                                                                                  |
| Con datos (persona)   | `<h2>` «Mis colaboraciones». Bajada: «Los proyectos de los que sos o fuiste parte. Darte de baja es permanente.» Terminada: «Dada de baja por vos el ‹fecha›», «Dada de baja por el colectivo el ‹fecha›» o «Terminó al finalizar el proyecto, el ‹fecha›»                                                                                                                                        |
| Vacío (colectivo)     | EmptyState: «Todavía no hay nadie en el equipo. Cuando aceptes una postulación, la persona aparece acá con su contacto.» Acción: «Ver postulaciones»                                                                                                                                                                                                                                              |
| Vacío (persona)       | EmptyState: «Todavía no formás parte de ningún equipo. Cuando un colectivo acepte tu postulación, el proyecto aparece acá.» Acción: «Explorar proyectos»                                                                                                                                                                                                                                          |
| Cargando              | Skeleton de dos tarjetas con `aria-busy`. En el diálogo, el botón de baja ocupado: «Dando de baja…» o «Desasociando…»                                                                                                                                                                                                                                                                             |
| Error de red          | Banner: «No pudimos cargar el equipo.» o «No pudimos cargar tus colaboraciones.», más «Revisá la conexión y probá de nuevo.» Botón «Reintentar»                                                                                                                                                                                                                                                   |
| Corte al confirmar    | En el diálogo: «No sabemos si se guardó la baja. Se cortó la conexión. Volvé a cargar la lista para ver en qué estado quedó.» Botón «Volver a cargar la lista»                                                                                                                                                                                                                                    |
| Diálogo (colectivo)   | «¿Desasociar a ‹nombre› de «‹proyecto›»?» «Es permanente: deja el equipo, dejás de ver su contacto y no va a poder volver a postularse a este proyecto. Si tiene otras postulaciones pendientes en este proyecto, también se cierran.» Motivo: «Motivo (opcional)», ayuda «Lo lee la persona. No se publica.» Botones «Mantener en el equipo» (foco inicial) y «Desasociar a ‹nombre›»            |
| Diálogo (persona)     | «¿Dar de baja tu colaboración en «‹proyecto›»?» «Es permanente: dejás el equipo, el colectivo deja de ver tu contacto y no vas a poder volver a postularte a este proyecto. Si tenés otras postulaciones pendientes en este proyecto, también se retiran.» Motivo con la ayuda «Lo lee el colectivo. No se publica.» Botones «Seguir en el equipo» (foco inicial) y «Dar de baja mi colaboración» |
| Validación            | No aplica: el motivo es opcional y sin largo máximo en el backend. Un motivo de solo espacios no se manda                                                                                                                                                                                                                                                                                         |
| Sin permiso (403)     | Colectivo: «Este proyecto es de otro colectivo. Solo su colectivo ve su equipo.» Enlace «Ir a Mis proyectos». Persona con cuenta de colectivo: «Esta sección es de las cuentas para colaborar.» Enlace «Ir a Mis proyectos»                                                                                                                                                                       |
| No existe (404)       | Proyecto: «No encontramos este proyecto. Puede que el enlace esté mal.» Enlace «Ir a Mis proyectos»                                                                                                                                                                                                                                                                                               |
| Éxito                 | Colectivo: «Desasociaste a ‹nombre› de «‹proyecto›».» Persona: «Te diste de baja de «‹proyecto›».»                                                                                                                                                                                                                                                                                                |
| Deshabilitado         | Proyecto finalizado: sin botón de baja y la nota «El proyecto está finalizado: la colaboración ya terminó.» No se usa `aria-disabled` porque no hay nada que hacer                                                                                                                                                                                                                                |
| 409 (general, hoy)    | En el diálogo: «No pudimos hacer la baja: la colaboración cambió mientras tanto.» Botón «Volver a la lista»                                                                                                                                                                                                                                                                                       |
| 409 (con X-03)        | Ya no aceptada: «Esta colaboración ya terminó: la otra parte dio la baja antes.» Finalizado: «El proyecto se finalizó y la colaboración ya terminó.» Cambio simultáneo: «Las colaboraciones cambiaron mientras tanto. Volvé a cargar la lista y probá de nuevo.»                                                                                                                                  |

## 6. Accesibilidad

- El botón de baja dice qué hace y a quién: «Desasociar a Federico Paz», «Dar de baja mi colaboración en Registro de raciones y donaciones». Variante peligro: la forma y el texto lo distinguen, no solo el color.
- ConfirmDialog con Radix `Dialog` (D18): foco inicial en la opción segura, Esc cierra, tocar afuera no, fondo inerte. Al cerrar sin cambios, el foco vuelve al botón que lo abrió. Al confirmar, el botón ya no existe: el foco va al título de la tarjeta movida (`tabindex="-1"`) o, si la lista quedó vacía, al título del EmptyState.
- El título del diálogo es `aria-labelledby` y el párrafo de consecuencias, `aria-describedby`, para que se lea entero al abrir.
- El toast es `aria-live="polite"` y no roba el foco.
- Cada integrante es un `<li>` con su `<article>`; el contacto, una `<dl>` (ver la ficha de contacto).
- «Participaron» y las terminadas tienen su propio `<h3>`: se llega con la navegación por títulos.

## Dudas de diseño

- **«Participaron» en la misma pantalla.** ¿Las bajas quedan visibles debajo del equipo actual, o se ocultan detrás de un Disclosure «Ver quiénes participaron»? Hace falta un boceto con un proyecto de muchas bajas.
- **Motivo de la baja.** ¿Campo visible siempre en el diálogo, o un Disclosure «Agregar un motivo»? Un campo en un diálogo destructivo lo hace más largo en el celular.
