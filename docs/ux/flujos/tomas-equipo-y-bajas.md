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

Todos bajo `/api`, como en los mocks (`src/mocks/escenarios.js`).

| Método y ruta                                             | Manda                               | Devuelve                                                                                                                                                                           |
| --------------------------------------------------------- | ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /proyectos/:id` y `GET /proyectos/:id/postulaciones` | —                                   | Los mismos de [postulaciones recibidas](tomas-postulaciones-recibidas.md#3-endpoints). El equipo son las ACEPTADA; «Participaron» son las FINALIZADA. Las dos traen `colaboradora` |
| `GET /colaboradoras/:id/contacto`                         | —                                   | El contacto de cada ACEPTADA mientras el proyecto está activo. Ver la [ficha de contacto](tomas-contacto-restringido.md)                                                           |
| `PATCH /proyectos/:id/postulaciones/:postulacionId`       | `{ estado: 'FINALIZADA', motivo? }` | 200 la colaboración dada de baja (`bajaPor: 'COLECTIVO'`). 404 si no es del proyecto o ya no tiene nada en pie. 409, abajo                                                         |
| `GET /colaboradoras/:id/postulaciones`                    | —                                   | Todas las de la persona, sin paginar (X-02). Mis colaboraciones muestra las ACEPTADA y FINALIZADA. 401, 403 si no es la de la sesión                                               |
| `PATCH /colaboradoras/:id/postulaciones/:postulacionId`   | `{ estado: 'FINALIZADA', motivo? }` | 200 la colaboración dada de baja (`bajaPor: 'COLABORADORA'`). 404 si no es suya. 409, abajo                                                                                        |

- **Qué hace la baja** (`colaboracion.service.js`, `desanotar`): alcanza a **todo lo que la persona tiene en pie en el proyecto**. Las aceptadas pasan a FINALIZADA y las pendientes a otros perfiles, a CANCELADA. Libera el lugar del cupo y corta el acceso al contacto. Después, la persona no puede volver a postularse a ese proyecto.
- **El motivo** es opcional. Lo ve la otra parte (`motivoBaja` en las dos vistas) y no sale en lo público (`desdePublica` lo borra).
- **409, tres causas** que hoy solo se distinguen por el texto (X-03): ya no está aceptada (la otra parte dio la baja antes); el proyecto está finalizado; las colaboraciones cambiaron mientras tanto. Hoy no traen `codigo` (X-03 abierto). Regla común a todas las fichas: sin `codigo`, el 409 muestra `FRASES.CONFLICTO_SIN_CODIGO` y la lista se vuelve a pedir al tocar «Volver a la lista»; con `codigo`, la frase de ese código (abajo).
- **X-07 resuelto** (PR #45): al finalizar el proyecto, las aceptadas pasan a FINALIZADA con `bajaPor: 'CIERRE_DEL_PROYECTO'`. Ya no hay baja posible y se pierde el acceso al contacto.
- **X-01 resuelto:** `GET /colaboraciones` devuelve solo ACEPTADA y FINALIZADA. Estas pantallas no lo usan.
- No hay endpoint para que la persona vea el contacto del colectivo: Mis colaboraciones no lo ofrece.

## 4. Recorrido con desvíos

**Colectivo: desasociar a alguien**

1. Mis proyectos → el proyecto → «Equipo y contactos».
2. Ve un grupo por perfil con CupoPerfil y, en cada integrante, nombre, «En el equipo desde el ‹fecha›», su contacto y «Desasociar a ‹nombre›». Debajo, el título «Participaron» y un Disclosure cerrado «Ver quiénes participaron (N)» con la lista, sin contacto ni botón (decisión 55).
3. Toca «Desasociar a ‹nombre›» y se abre el ConfirmDialog, con el motivo opcional detrás de «Agregar un motivo» (decisión 56).
4. Confirma. Con 200 se cierra, la persona pasa a «Participaron», el cupo baja y sale el toast.

**Persona: darse de baja**

1. Mi actividad → «Mis colaboraciones».
2. Ve cada proyecto con el perfil, «En el equipo desde el ‹fecha›» y «Dar de baja mi colaboración en ‹proyecto›». Las terminadas, debajo, con quién dio la baja y cuándo.
3. Toca el botón y se abre el ConfirmDialog, con el motivo opcional detrás de «Agregar un motivo» (decisión 56).
4. Confirma. Con 200 se cierra, el proyecto pasa a las terminadas y sale el toast.

**Desvíos de los dos lados**

- «Seguir en el equipo» o Esc cierran el diálogo sin cambios. Tocar afuera no lo cierra.
- Error de red o 409 al confirmar: el error va dentro del diálogo. Con 409, el diálogo pierde el botón de baja, ofrece «Volver a la lista» y la lista se vuelve a pedir.
- **Proyecto finalizado (colectivo):** con X-07 resuelto, al finalizar todas las aceptadas pasan a FINALIZADA, así que el equipo actual queda vacío y todos van a «Participaron». No se muestra el EmptyState de equipo vacío («Ver postulaciones» no tiene sentido): va un Banner arriba y «Participaron» a la vista, con su Disclosure «Ver quiénes participaron (N)» (estado «Proyecto finalizado», abajo; cerrado también acá, como en el resto).
- Proyecto finalizado (persona): sin botón de baja, con la nota del estado.
- 403 o 404 de la API al cargar la pantalla: ErrorPage con un camino de vuelta. El 403 del contacto de una persona no entra acá: falla solo su bloque y el resto del equipo se sigue viendo (decisión 53, [ficha de contacto](tomas-contacto-restringido.md)). El rol equivocado no llega a la pantalla: lo resuelve RutaPrivada (ErrorPage `tipo="sin-permiso"`, «Ir al inicio» del rol).

## 5. Estados

Los errores de la API y de la red usan las frases de `src/lib/errores.js`, citadas por su clave. Lo que la ficha agrega y no está en ese módulo va marcado como **propuesta**.

| Estado                          | Texto                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Con datos (colectivo)           | `<h2>` «Equipo y contactos». Bajada: «Quién ocupa cada perfil y su contacto para coordinar. El contacto se ve mientras la persona está en el equipo y el proyecto sigue activo.» Abajo, `<h3>` «Participaron» y Disclosure cerrado «Ver quiénes participaron (N)»                                                                                                                                                                                                             |
| Con datos (persona)             | `<h2>` «Mis colaboraciones». Bajada: «Los proyectos de los que sos o fuiste parte. Darte de baja es permanente.» Terminada: «Dada de baja por vos el ‹fecha›», «Dada de baja por el colectivo el ‹fecha›» o «Terminó al finalizar el proyecto, el ‹fecha›»                                                                                                                                                                                                                    |
| Vacío (colectivo)               | Solo con el proyecto activo. EmptyState: «Todavía no hay nadie en el equipo. Cuando aceptes una postulación, la persona aparece acá con su contacto.» Acción: «Ver postulaciones»                                                                                                                                                                                                                                                                                             |
| Proyecto finalizado (colectivo) | Banner (propuesta): «Este proyecto está finalizado: el equipo terminó y ya no se ve el contacto.» Sin EmptyState de vacío y con «Participaron» a la vista                                                                                                                                                                                                                                                                                                                     |
| Vacío (persona)                 | EmptyState: «Todavía no formás parte de ningún equipo. Cuando un colectivo acepte tu postulación, el proyecto aparece acá.» Acción: «Explorar proyectos»                                                                                                                                                                                                                                                                                                                      |
| Cargando                        | Skeleton de dos tarjetas con `aria-busy`. En el diálogo, el botón de baja ocupado: «Dando de baja…» o «Desasociando…»                                                                                                                                                                                                                                                                                                                                                         |
| Error de red                    | Banner con el título «No pudimos cargar el equipo» o «No pudimos cargar tus colaboraciones» (propuesta) y `FRASES.RED`. Botón «Reintentar»                                                                                                                                                                                                                                                                                                                                    |
| Corte al confirmar              | En el diálogo: `FRASES.CORTE_AL_ENVIAR`. Botón «Volver a cargar la lista» (propuesta)                                                                                                                                                                                                                                                                                                                                                                                         |
| Diálogo (colectivo)             | «¿Desasociar a ‹nombre› de «‹proyecto›»?» «Es permanente: deja el equipo, dejás de ver su contacto y no va a poder volver a postularse a este proyecto. Si tiene otras postulaciones pendientes en este proyecto, también se cierran.» Motivo dentro de un Disclosure «Agregar un motivo» (decisión 56), cerrado al abrir el diálogo: «Motivo (opcional)», ayuda «Lo lee la persona. No se publica.» Botones «Mantener en el equipo» (foco inicial) y «Desasociar a ‹nombre›» |
| Diálogo (persona)               | «¿Dar de baja tu colaboración en «‹proyecto›»?» «Es permanente: dejás el equipo, el colectivo deja de ver tu contacto y no vas a poder volver a postularte a este proyecto. Si tenés otras postulaciones pendientes en este proyecto, también se retiran.» Motivo dentro del Disclosure «Agregar un motivo» (decisión 56), con la ayuda «Lo lee el colectivo. No se publica.» Botones «Seguir en el equipo» (foco inicial) y «Dar de baja mi colaboración»                    |
| Validación                      | No aplica: el motivo es opcional y sin largo máximo en el backend. Un motivo de solo espacios no se manda                                                                                                                                                                                                                                                                                                                                                                     |
| Sin permiso (403)               | 403 de la API (otro colectivo): ErrorPage con `titulo` «Este proyecto es de otro colectivo» y `descripcion` «Solo su colectivo ve su equipo.» Enlace «Ir a Mis proyectos». Rol equivocado: RutaPrivada (ErrorPage `tipo="sin-permiso"`, «Ir al inicio» del rol)                                                                                                                                                                                                               |
| No existe (404)                 | Proyecto: «No encontramos este proyecto. Puede que el enlace esté mal.» Enlace «Ir a Mis proyectos»                                                                                                                                                                                                                                                                                                                                                                           |
| Éxito                           | Colectivo: «Desasociaste a ‹nombre› de «‹proyecto›».» Persona: «Te diste de baja de «‹proyecto›».»                                                                                                                                                                                                                                                                                                                                                                            |
| Deshabilitado                   | Persona, proyecto finalizado: sin botón de baja y la nota «El proyecto está finalizado: la colaboración ya terminó.» No se usa `aria-disabled` porque no hay nada que hacer. Del lado del colectivo, solo si llega una ACEPTADA de un proyecto finalizado (un cierre a medias): esa tarjeta, sin botón de baja y con la misma nota                                                                                                                                            |
| 409 sin código (hoy)            | En el diálogo: `FRASES.CONFLICTO_SIN_CODIGO`. Botón «Volver a la lista»                                                                                                                                                                                                                                                                                                                                                                                                       |
| 409 con código                  | Ya no aceptada: `FRASES_POR_CODIGO.ESTADO_COLABORACION_INVALIDO`. Finalizado: `FRASES_POR_CODIGO.PROYECTO_FINALIZADO`. Cambio simultáneo: `FRASES_POR_CODIGO.COLABORACION_MODIFICADA`                                                                                                                                                                                                                                                                                         |

## 6. Accesibilidad

- El botón de baja dice qué hace y a quién: «Desasociar a Federico Paz», «Dar de baja mi colaboración en Registro de raciones y donaciones». Variante peligro: la forma y el texto lo distinguen, no solo el color.
- ConfirmDialog con Radix `Dialog` (D18): foco inicial en la opción segura, Esc cierra, tocar afuera no, fondo inerte. Al cerrar sin cambios, el foco vuelve al botón que lo abrió. Al confirmar, el botón ya no existe: el foco va al título de la tarjeta movida (`tabindex="-1"`) o, si la lista quedó vacía, al título del EmptyState.
- El título del diálogo es `aria-labelledby` y el párrafo de consecuencias, `aria-describedby`, para que se lea entero al abrir.
- El toast es `aria-live="polite"` y no roba el foco.
- Cada integrante es un `<li>` con su `<article>`; el contacto, una `<dl>` (ver la ficha de contacto).
- «Participaron» y las terminadas tienen su propio `<h3>`: se llega con la navegación por títulos. El h3 «Participaron» queda siempre a la vista; la lista va dentro de un Disclosure (botón con `aria-expanded`, cerrado al cargar) cuyo nombre lleva la cantidad: «Ver quiénes participaron (N)».
- **Motivo:** el Disclosure «Agregar un motivo» del diálogo es un botón con `aria-expanded`; al abrirlo, el foco va al campo «Motivo (opcional)». Si el diálogo se cierra con texto escrito en el motivo, no se guarda: el diálogo vuelve a abrirse limpio.

## Dudas de diseño

- Decidido el 15/11/2026 (decisión 55): el h3 «Participaron» queda a la vista y la lista va dentro de un Disclosure cerrado «Ver quiénes participaron (N)» (boceto B).
- Decidido el 15/11/2026 (decisión 56): «Motivo (opcional)» va dentro de un Disclosure «Agregar un motivo» en el ConfirmDialog (boceto B), para que la consecuencia y los dos botones entren sin desplazarse en un 375 × 667.
