# Ficha: Avance, logros y cierre del proyecto

Ficha corta (D25) · ítem N-115 del [backlog](../../backlog-nico.md) · la construye Bruno · 14/11/2026

Ruta: `/mis-proyectos/:id/avance` («Avance y logros», una sección de la gestión del proyecto). Backend verificado en `origin/dev` (`1b0ddeb`).

## 1. Para quién y para qué

- **Quién:** la cuenta del colectivo dueño del proyecto.
- **Para qué:** contar cuánto avanzó el proyecto cargando logros (un hito con su fecha y el porcentaje del proyecto que representa), corregirlos y, al terminar, finalizar el proyecto.
- **Quién más lo ve:** el avance y los logros salen en la página pública del proyecto (`#avance`, pantalla de Nico) y en las tarjetas de Explorar.

## 2. Patrón

- _Seguimiento de un pedido_ (lineamientos, sección 2): una línea de hitos con fecha y el avance arriba, en texto y con una barra.
- **El modelo de la API no es un checklist.** Un logro es `{ descripcion, porcentajeConcrecion, fecha }` y el avance del proyecto (`porcentajeActual`) es el porcentaje **del último logro cargado**. No hay logros «pendientes» ni «cumplidos»: la maqueta («3 de 7 logros cumplidos», marcar y desmarcar) promete algo que la API no hace (ver «Dudas»).
- Finalizar es irreversible: ConfirmDialog antes (decisión 12).
- **Componentes:** SectionNav, Breadcrumbs, AvanceProyecto (barra continua, decisión 25), LogroList, Field, Button, Disclosure (formulario «Cargar un logro»), ConfirmDialog, Toast, Banner, EmptyState, Skeleton, ErrorPage.

## 3. Endpoints

| Uso                | Método y ruta                               | Manda                                                                                | Devuelve                                                                                 |
| ------------------ | ------------------------------------------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| Cargar el proyecto | `GET /api/proyectos/:id`                    | —                                                                                    | Proyecto con `logros`, `porcentajeActual`, `estado` y `colaboraciones`                   |
| Listar logros      | `GET /api/proyectos/:id/logros`             | —                                                                                    | Array `{ id, descripcion, porcentajeConcrecion, fecha }`, en el orden en que se cargaron |
| Cargar un logro    | `POST /api/proyectos/:id/logros`            | `{ descripcion, porcentajeConcrecion (0 a 100), fecha? }` (sin fecha toma la de hoy) | 201 con el logro                                                                         |
| Corregir un logro  | `PATCH /api/proyectos/:id/logros/:logroId`  | Solo lo que cambió                                                                   | 200 con el logro                                                                         |
| Borrar un logro    | `DELETE /api/proyectos/:id/logros/:logroId` | —                                                                                    | 204                                                                                      |
| Finalizar          | `PATCH /api/proyectos/:id`                  | `{ estado: "FINALIZADO" }`, sin otros campos                                         | 200 con el proyecto finalizado                                                           |

- **X-07 (cascada al finalizar): resuelto en `origin/dev`** (PR #45, commits `74f2386` a `bc25b0e`). Al finalizar, el proyecto se guarda primero (desde ahí no entran postulaciones ni aceptaciones) y después las aceptadas pasan a `FINALIZADA` y las pendientes a `CANCELADA`. Volver a finalizar un proyecto ya finalizado responde 200 y completa un cierre que haya quedado a medias. El colectivo pierde el acceso al contacto del equipo cuando el proyecto se finaliza (documentación de `GET /colaboradoras/:id/contacto`). Falta que Tomás lo dé por cerrado en el backlog (D10).
- **No hay `DELETE /proyectos/:id`.** La maqueta tiene «Eliminar proyecto»; en React no va hasta que exista el endpoint.
- **Detalles de la API que tocan la pantalla:** el avance sigue el orden de carga y no la fecha (si se corrige la fecha de un logro viejo, el avance no cambia). La API deja cargar, corregir y borrar logros en un proyecto finalizado (`proyecto.service.js`: `agregarLogro`, `actualizarLogro` y `quitarLogro` no miran el estado). El front los bloquea: lo finalizado no cambia (decidido el 14/11/2026).
- **Errores** (código según `origin/feat/codigo-de-error`, sin mergear, X-03): `DATOS_INVALIDOS` (400), `PROYECTO_FINALIZADO` (409, al intentar editar datos de un proyecto finalizado), `COLABORACION_MODIFICADA` (409, el cierre de las colaboraciones no terminó), proyecto cambiado por otro pedido (409, sin código: ver la [ficha de perfiles](bruno-perfiles-y-cupo.md#3-endpoints)), `SIN_PERMISO` (403), `NO_ENCONTRADO` (404).

## 4. Recorrido

1. Mis proyectos → tarjeta → SectionNav «Avance y logros».
2. **Cargar un logro:** «Cargar un logro» abre el formulario → «Agregar logro» → el logro aparece arriba de la lista y el avance se actualiza → toast.
3. **Corregir:** «Corregir el logro ‹descripción›» abre el mismo formulario en el lugar → «Guardar cambios».
4. **Borrar:** «Borrar el logro ‹descripción›» → ConfirmDialog → «Borrar el logro» → toast.
5. **Finalizar:** bloque «Cerrar el proyecto», al final, con la ayuda de cargar antes el último logro → «Finalizar proyecto» → ConfirmDialog → «Sí, finalizar» → la sección queda de solo lectura → toast.

Desvíos: Esc o «Cancelar» cierran el formulario o el diálogo y devuelven el foco al botón que los abrió. Error al finalizar: el error queda dentro del diálogo. Sesión vencida: aviso, login y vuelta con lo escrito (D9).

## 5. Estados

| Estado            | Texto                                                                                                                                                                                                                                                                                                                                                                                                            |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Con datos         | Arriba: AvanceProyecto «Avance: 60 %» y «Según el último logro, del 12 de noviembre de 2026». LogroList, del más nuevo al más viejo: «‹descripción›» · «12 de noviembre de 2026» · «El proyecto llegó al 60 %»                                                                                                                                                                                                   |
| Vacío             | «Todavía no cargaste logros» · «Cada logro cuenta algo que el equipo terminó y cuánto avanzó el proyecto con eso. Se ve en la página pública.» · «Cargar un logro»                                                                                                                                                                                                                                               |
| Formulario        | «Qué se logró» (ayuda: «Algo concreto que se pueda ver terminado. Por ejemplo, «Carga de donaciones desde el celular».») · «Avance del proyecto con este logro (%)» (ayuda: «De 0 a 100. Pasa a ser el avance del proyecto.») · «Fecha (opcional)» (ayuda: «Si la dejás vacía, se usa la de hoy.»)                                                                                                               |
| Cargando          | Skeleton del avance y de 3 logros, con `aria-busy`. Al guardar: «Agregando logro…», «Guardando cambios…», «Borrando el logro…», «Finalizando el proyecto…»                                                                                                                                                                                                                                                       |
| Validación        | «Escribí qué se logró.» · «Indicá el avance con un número de 0 a 100.» · «Revisá la fecha.» Si el porcentaje es menor que el avance actual, aviso sin bloquear: «Es menos que el avance actual (60 %). Si lo guardás, el avance del proyecto baja a 40 %.» Solo al cargar un logro nuevo o al corregir el último (el avance es el del último logro); al corregir otro logro el avance no cambia y el aviso no va |
| Error de red      | Banner: «No pudimos cargar los logros. Revisá la conexión y volvé a intentar.» · «Reintentar». Al guardar: «No pudimos guardar el logro. Revisá la conexión y volvé a intentar. Lo que escribiste sigue acá.»                                                                                                                                                                                                    |
| Sin permiso       | ErrorPage 403: «Este proyecto es de otro colectivo» · «Volver a Mis proyectos»                                                                                                                                                                                                                                                                                                                                   |
| No existe         | ErrorPage 404: «No encontramos este proyecto» · «Volver a Mis proyectos»                                                                                                                                                                                                                                                                                                                                         |
| 409               | Proyecto cambiado: «Alguien más cambió este proyecto mientras lo editabas. Volvé a cargarlo para ver la versión actual y repetí el cambio.» · «Volver a cargar». `COLABORACION_MODIFICADA` al finalizar: «El proyecto quedó finalizado, pero no pudimos cerrar todas sus postulaciones. Volvé a finalizarlo para completar el cierre.» · «Finalizar de nuevo»                                                    |
| Éxito             | Toasts: «Cargaste el logro. El avance del proyecto es 60 %.» · «Guardaste los cambios del logro.» · «Borraste el logro.» · «Finalizaste «‹título›». Ya no recibe postulaciones.»                                                                                                                                                                                                                                 |
| Bloque de cierre  | «Cerrar el proyecto» · «Si querés dejar un último logro, como «Sistema en producción», cargalo antes de finalizar: después los logros ya no cambian.» · «Finalizar proyecto»                                                                                                                                                                                                                                     |
| Deshabilitado     | Proyecto finalizado: sin «Cargar un logro» ni botones de cambio (decisión del front, 14/11/2026). Banner «Este proyecto está finalizado. Su avance y sus logros quedan a la vista en la página pública.» y enlace «Ver la página pública»                                                                                                                                                                        |
| Diálogo borrar    | «¿Borrar el logro «‹descripción›»?» · «Deja de verse en la página del proyecto. No se puede deshacer.» Si es el último cargado: «El avance del proyecto pasa a ser el del logro anterior (40 %).» Si es el único: «El avance del proyecto vuelve a 0 %.» · «Cancelar» (foco inicial) · «Borrar el logro»                                                                                                         |
| Diálogo finalizar | «¿Finalizar «‹título›»?» · «Al finalizarlo:» · «Se cierra la convocatoria y no se reciben más postulaciones.» · «Las 4 postulaciones pendientes se cierran sin aceptar.» · «El proyecto queda como finalizado, con sus logros a la vista.» · «Seguir trabajando» (foco inicial) · «Sí, finalizar» (el texto de la maqueta, sin cambios: D10)                                                                     |

El diálogo de finalizar usa el texto de la maqueta (`gestionar-proyecto.html`) tal cual, porque D10 no deja tocarlo hasta que Tomás confirme X-07. **Propuesta pendiente de Tomás** (ver «Dudas»): agregar la viñeta «El equipo deja de estar activo: sus colaboraciones quedan como finalizadas y dejás de ver sus contactos.» y «No se puede deshacer.», y cambiar el botón a «Finalizar proyecto», porque así lo hace la API en `origin/dev`. Sin pendientes, la segunda viñeta no va. El número de pendientes sale de `GET /proyectos/:id/postulaciones`.

## 6. Accesibilidad

- **Avance:** el porcentaje va en texto; la barra es decorativa o un `progressbar` con `aria-valuenow` y `aria-valuetext="60 %"`, nunca las dos cosas a la vez.
- **LogroList:** una lista (`ol`, de más nuevo a más viejo) con la fecha en `<time datetime>`. Los botones nombran el logro: «Corregir el logro Carga de donaciones».
- **Formulario en el lugar:** al abrirse, el foco va a «Qué se logró»; al cerrarse, vuelve al botón que lo abrió. El aviso de porcentaje menor va enlazado al campo con `aria-describedby` y no es un error (`aria-invalid` queda en `false`).
- **ConfirmDialog:** foco inicial en la opción segura («Cancelar», «Seguir trabajando»), Esc cierra, tocar afuera no. El botón destructivo dice lo que hace. Si falla, el error queda dentro del diálogo y el foco va al mensaje.
- **Después de finalizar:** el foco va al Banner de proyecto finalizado, que tiene `tabindex="-1"`; el toast no roba el foco.
- Toasts con `aria-live="polite"`. Controles de 44×44 px o más. Se respeta `prefers-reduced-motion` en la barra de avance.

## Dudas de diseño

1. **LogroList: checklist o línea de hitos.** La maqueta y los lineamientos (sección 3: «Checklist. Progreso en texto») muestran logros que se marcan y desmarcan, con «3 de 7 cumplidos». La API guarda hitos ya cumplidos, cada uno con el porcentaje del proyecto. Esta ficha sigue a la API. Hace falta un boceto de la línea de hitos y que Nico decida si se cambia el componente o se le pide a Bruno un campo `cumplido` en el logro.
2. Decidido el 14/11/2026: el front bloquea los logros de un proyecto finalizado; el último logro se carga antes de finalizar.
3. **Dónde va «Finalizar proyecto».** Hoy, al final de «Avance y logros», como en la maqueta. Podría ir en «Editar proyecto» o en un menú de la cabecera del proyecto. Conviene verlo en el boceto de la gestión, a 375 px.
4. **Texto del diálogo de finalizar.** X-07 ya está resuelto en `origin/dev` (PR #45), pero falta que Tomás lo confirme (D10). Propuesta para cuando lo haga: sumar la viñeta del equipo y los contactos, «No se puede deshacer.» y el botón «Finalizar proyecto». Hasta entonces queda el texto de la maqueta.
