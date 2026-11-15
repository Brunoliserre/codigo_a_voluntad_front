# Ficha: Buscar colaboradoras y perfil público

Ficha corta (D25) · ítem N-115 del [backlog](../../backlog-nico.md) · la construye Bruno · 14/11/2026

Rutas: `/colaboradoras` («Personas» en la barra del colectivo) y `/colaboradoras/:id`. Backend verificado en `origin/dev` (`1b0ddeb`).

## 1. Para quién y para qué

- **Quién:** la cuenta de un colectivo con sesión. En el [mapa del sitio](../mapa-sitio.md) estas rutas son solo para el colectivo (propuesta); la API las sirve sin sesión.
- **Para qué:** encontrar personas con las habilidades que le faltan a un proyecto, leer su perfil y escribirles desde uno de sus proyectos (caso de uso d y f del enunciado).
- **Tarea medida:** «Buscar colaboradoras por habilidad», 3 clics desde el inicio (tarea 19 del mapa).

## 2. Patrón

- **Búsqueda:** _catálogo con filtros_, el mismo de Explorar (lineamientos, sección 2): buscador, chip «Habilidades» (FilterChip) con hoja inferior en el celular y desplegable en escritorio (decisión 11), filtros que se aplican solos y quedan en la URL, contador de tramo y paginador. El chip aplica cada cambio al elegirlo, sin «Aplicar» (decisiones 7 y 11): su pie dice «Limpiar» y «Listo».
- **Perfil público:** _ficha del vendedor_: quién es, qué sabe hacer, dónde participó y un solo botón principal: «Escribirle a ‹nombre›».
- Los textos usan «personas»: el dominio dice «colaboradora» y la interfaz va en voz neutra (D22). La barra dice «Personas».
- **Componentes:** chips de filtro con hoja inferior, Field (buscador), Pagination, EmptyState, Skeleton, Banner, Breadcrumbs, Button, ErrorPage. La tarjeta de persona no existe en el catálogo (ver «Dudas»). Layout: barra del colectivo y AccountMenu.

## 3. Endpoints

| Uso                     | Método y ruta                                                        | Manda                                                                                                                              | Devuelve                                                                                                                                                                                                                     |
| ----------------------- | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Opciones del chip       | `GET /api/habilidades`                                               | —                                                                                                                                  | Array `{ id, titulo, codigo, descripcion }`                                                                                                                                                                                  |
| Buscar                  | `GET /api/colaboradoras`                                             | Query `q` (texto, hasta 100 caracteres), `habilidades` (lista JSON de códigos: `["desarrollo_web_con_react"]`), `pagina`, `limite` | Sobre paginado `{ resultados, pagina, limite, total, totalPaginas }`. Cada persona: `nombreVisible`, `pronombres`, `presentacion`, `habilidades`, `aceptaMensajesInternos`, `cuentaGithub`, `cuentaGitlab`, `colaboraciones` |
| Perfil público          | `GET /api/colaboradoras/:id`                                         | —                                                                                                                                  | La persona. `mediosDeContacto` trae solo el tipo, nunca el valor. `colaboraciones` son sus participaciones no anónimas: `{ estado, proyectoId, proyectoTitulo, perfilDescripcion, fechaInicio, fechaFin }`                   |
| Proyectos para escribir | `GET /api/colectivos/:colectivoId/proyectos?estado=ACTIVO&limite=50` | —                                                                                                                                  | Para saber si el colectivo tiene algún proyecto activo desde el cual escribir                                                                                                                                                |

- **Filtro de habilidades:** la API devuelve las personas con **alguna** de las habilidades elegidas, no con todas (`$in` en `colaboradora.repository.js`). El chip lo dice.
- **En la URL del front:** `/colaboradoras?q=react&habilidad=desarrollo_web_con_react&habilidad=desarrollo_backend_con_node&pagina=2`. El front arma la lista JSON para la API.
- **Orden:** fijo por fecha de alta, lo más viejo primero; no hay `?orden=` (X-02 abierto; la rama `origin/feat/contrato-paginado` lo agrega).
- **Contacto:** esta pantalla no lo muestra. `GET /colaboradoras/:id/contacto` es el contacto restringido de Tomás (N-114).
- **No hay ubicación** de la persona en la API: no hay filtro por provincia ni localidad.
- **GitHub y GitLab:** `cuentaGithub` y `cuentaGitlab` son texto libre. El registro pide solo el usuario («Solo tu usuario, sin la dirección.», [ficha de Tomás](tomas-login-registro.md)) y esta pantalla arma el enlace. Decidido el 14/11/2026 (decisión 30): si el valor guardado ya es una dirección (perfiles viejos o de la seed), el front toma solo el usuario para armar el enlace. Propuesta, no decidida, el detalle de la regla: el del [registro](tomas-login-registro.md#3-endpoints).

## 4. Recorrido

1. Barra «Personas» → **Buscar personas**.
2. Chip «Habilidades» → elegir una o más → la lista se actualiza sola y la URL cambia. En el celular, «Listo» cierra la hoja (no suma clic, mapa del sitio).
3. Escribir en el buscador → la búsqueda corre al dejar de escribir (o con Enter).
4. Tarjeta → nombre de la persona → **Perfil público** (`/colaboradoras/:id`).
5. «Escribirle a ‹nombre›» → [Enviar mensaje](bruno-enviar-mensaje.md).

Desvíos: «Limpiar filtros» (visible solo con filtros activos, decisión 10). «Atrás» del navegador vuelve a la búsqueda con los mismos filtros y página. Sin sesión o con sesión de persona colaboradora: lo resuelve RutaPrivada (X-09), que lleva a Ingresar o muestra ErrorPage `tipo="sin-permiso"` con «Ir al inicio» del rol. La pantalla no define un 403 propio. Id que no existe: 404.

## 5. Estados

Los errores de la API y de la red usan las frases de `src/lib/errores.js`, citadas por su clave. Lo que la ficha agrega y no está en ese módulo va marcado como **propuesta**.

### Buscar personas

| Estado         | Texto                                                                                                                                                                                                                                                                                                                                                                        |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Con datos      | Título «Buscar personas». Bajada (solo en escritorio): «Personas registradas para colaborar. Filtrá por habilidad y escribiles desde uno de tus proyectos.» Contador: «Mostrando 1 a 10 de 23 personas». Cada tarjeta: nombre (enlace), pronombres, habilidades, las dos primeras líneas de la presentación y «No recibe mensajes por la plataforma» cuando corresponde      |
| Chip           | Como lo dibuja FilterChip: «Habilidades» sin filtro; con una elegida, el nombre de esa habilidad (el lector oye «Habilidades: ‹habilidad›»); con dos o más, «Habilidades · 2». Dentro, la `leyenda` «Personas con alguna de estas habilidades» y la lista de checkboxes. Pie: «Limpiar» y «Listo»                                                                            |
| Vacío filtrado | «No encontramos personas con esos filtros» · «Probá con menos habilidades o con otra palabra.» · «Limpiar filtros»                                                                                                                                                                                                                                                           |
| Vacío total    | «Todavía no hay personas registradas para colaborar» · «Cuando alguien se registre, va a aparecer acá.»                                                                                                                                                                                                                                                                      |
| Cargando       | Skeleton de 4 tarjetas, con `aria-busy` en la lista. El contador dice «Buscando…»                                                                                                                                                                                                                                                                                            |
| Validación     | Buscador de más de 100 caracteres: «Escribí hasta 100 caracteres.» (el campo tiene `maxlength`)                                                                                                                                                                                                                                                                              |
| Error de red   | Banner con el título «No pudimos cargar las personas» (propuesta) y `FRASES.RED` · «Reintentar». Si fallan solo las habilidades: FilterChip no tiene estado de error ni de carga para sus opciones, así que el chip no se dibuja y, en su lugar, un Banner chico dice «No pudimos cargar las habilidades.» (propuesta) con «Reintentar». La búsqueda por texto sigue andando |
| Sin permiso    | Rol equivocado: RutaPrivada (ErrorPage `tipo="sin-permiso"`, texto genérico, «Ir al inicio» del rol). La pantalla no define uno propio                                                                                                                                                                                                                                       |
| Más allá       | `?pagina=` mayor que `totalPaginas`: se muestra la última página                                                                                                                                                                                                                                                                                                             |

### Perfil público

| Estado        | Texto                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Con datos     | Breadcrumbs «Personas › ‹nombre›». Título: el nombre, con los pronombres debajo. «Presentación». «Habilidades». «Cuentas»: «GitHub: ‹cuenta›» y «GitLab: ‹cuenta›» (si las tiene), cada una como enlace armado a `https://github.com/‹cuenta›` o `https://gitlab.com/‹cuenta›`. «Dónde participó»: «En el equipo de ‹proyecto›, como ‹perfil›» (aceptada) o «Colaboró en ‹proyecto›, como ‹perfil›, hasta el ‹fecha›» (finalizada), con el título como enlace a `/proyectos/:id`. Botón «Escribirle a ‹nombre›» |
| Vacíos        | Sin presentación: «Todavía no escribió una presentación.» Sin participaciones: «Todavía no participó en proyectos de Código a Voluntad.» Sin habilidades: «Todavía no cargó habilidades.»                                                                                                                                                                                                                                                                                                                       |
| Cargando      | Skeleton de la cabecera y de las secciones                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Error de red  | Banner con el título «No pudimos cargar este perfil» (propuesta) y `FRASES.RED` · «Reintentar»                                                                                                                                                                                                                                                                                                                                                                                                                  |
| No existe     | ErrorPage 404: «No encontramos a esta persona» · «Volver a Buscar personas»                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Deshabilitado | «Escribirle a ‹nombre›» con `aria-disabled` y la nota enlazada, en dos casos: «‹nombre› no recibe mensajes por la plataforma.» (`aceptaMensajesInternos: false`) · «Para escribirle necesitás un proyecto activo: el mensaje sale desde uno de tus proyectos.» con enlace «Nuevo proyecto»                                                                                                                                                                                                                      |

## 6. Accesibilidad

- **Orden del foco:** título, buscador, chip «Habilidades», «Limpiar filtros», contador, lista y Pagination. Al cambiar de página, el foco va al título de la lista.
- **Buscador:** `<form role="search">` con etiqueta visible («Buscar por nombre o presentación»). El resultado se anuncia en una región `aria-live="polite"` con el contador («23 personas»), sin mover el foco.
- **Chip:** botón con `aria-expanded`. La hoja inferior (Radix Popover en escritorio, hoja con foco atrapado en el celular) devuelve el foco al chip al cerrarse; Esc la cierra. Las habilidades son checkboxes reales dentro de un `fieldset`.
- **Tarjeta:** un solo enlace (el nombre). «No recibe mensajes por la plataforma» va en texto, no solo con un ícono.
- **Perfil:** un `h1` con el nombre y un `h2` por sección. Los enlaces a las cuentas externas dicen a dónde van («Perfil de GitHub de ‹nombre›») y avisan que abren otro sitio.
- **Botón deshabilitado** con `aria-disabled` y el motivo con `aria-describedby`: sigue en el orden de Tab.
- Controles de 44×44 px o más. Sin desborde a 320 px. Se respeta `prefers-reduced-motion` en la hoja inferior.

## Dudas de diseño

1. **Tarjeta de persona.** No hay componente: PostulanteCard (D6) muestra nombre, habilidades y presentación, pero trae acciones de aceptar y rechazar. Opciones: PostulanteCard sin acciones, o una tarjeta nueva en el catálogo (lineamientos, sección 3: si falta, primero se agrega al catálogo). Hace falta un boceto con las dos.
2. Decidido el 14/11/2026: GitHub y GitLab se muestran como enlace armado (`github.com/‹cuenta›`); el registro pide solo el usuario.
3. **Participaciones en el perfil.** La API muestra en qué proyectos participó la persona, salvo las anónimas. Conviene confirmar en el boceto que esa lista no se lea como un ranking ni como una evaluación.
