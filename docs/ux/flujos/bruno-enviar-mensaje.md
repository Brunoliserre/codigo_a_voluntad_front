# Ficha: Enviar un mensaje a una persona

Ficha corta (D25) · ítem N-115 del [backlog](../../backlog-nico.md) · la construye Bruno · 14/11/2026

Ruta: `/colaboradoras/:id/mensaje`. Backend verificado en `origin/dev` (`1b0ddeb`).

## 1. Para quién y para qué

- **Quién:** la cuenta de un colectivo con sesión que encontró a una persona en «Buscar personas» y quiere invitarla a un proyecto (caso de uso f del enunciado: contacto interno).
- **Qué quiere lograr:** que la persona lea en su bandeja de Código a Voluntad de qué proyecto se trata y, si quiere, para qué perfil.
- **Lo que no hace:** la persona no puede responder por la plataforma y el colectivo no tiene lista de enviados (extra P2). La pantalla lo dice antes de enviar.

## 2. Patrón

- _Contactar al vendedor_ (formulario corto de consulta): de qué proyecto, para qué perfil y el mensaje, en ese orden (decisión 47: los dos Select arriba y «Mensaje» abajo).
- **Escritorio:** dos columnas. A la izquierda el formulario; a la derecha, la tarjeta de persona de la decisión 45, sin acciones (sin «Ver perfil» ni «Enviar mensaje»: ya se está escribiendo), con nombre, pronombres y habilidades, y qué va a ver cuando le llegue el mensaje (su texto y desde qué proyecto y para qué perfil se lo escribís), para que la columna no quede vacía. En el celular es una sola columna y la tarjeta no se muestra.
- **Pantalla propia, no diálogo.** El mapa del sitio deja la elección a esta ficha. Va en una ruta: el mensaje puede ser largo (hasta 1.000 caracteres), en el celular el teclado tapa un diálogo, y con la ruta el borrador sobrevive a la sesión vencida (D9) y el «atrás» funciona.
- **Componentes:** Breadcrumbs («Personas › ‹nombre› › Escribir un mensaje»), Select, Field (área de texto con contador), Button, Banner, Toast, Skeleton, ErrorPage, y la tarjeta de persona del catálogo (decisión 45) en la columna derecha.

## 3. Endpoints

| Uso                     | Método y ruta                                                        | Manda                                                                                                        | Devuelve                                                                                         |
| ----------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| Destinataria            | `GET /api/colaboradoras/:id`                                         | —                                                                                                            | `nombreVisible` y `aceptaMensajesInternos`                                                       |
| Proyectos del colectivo | `GET /api/colectivos/:colectivoId/proyectos?estado=ACTIVO&limite=50` | —                                                                                                            | Sobre paginado con los proyectos activos y sus `perfiles`                                        |
| Enviar                  | `POST /api/colaboradoras/:id/mensajes`                               | `{ proyectoId, perfilId?, contenido }` (`contenido` de 1 a 1.000 caracteres). El remitente sale de la sesión | 201 con el mensaje: `{ id, proyectoId, perfilId, contenido, fecha, leido: false, envioExterno }` |

- Solo puede enviar una cuenta del colectivo dueño del proyecto elegido (si no, 403).
- **Pendiente de verificar en la tanda 0 del paso 2:** el backend (origin/dev 55db682, 15/11) mergeó X-02 y X-03; `GET /proyectos/:id/postulaciones` viene paginado (`limite` 10, máx. 50, orden `recientes`) sin filtro por estado, y `ProyectoModificadoError` trae `PROYECTO_MODIFICADO`. Esta pantalla pide los proyectos activos con `limite=50`, que sigue dentro del máximo.
- **Errores** (código según `origin/feat/codigo-de-error`, sin mergear, X-03): `NO_ENCONTRADO` (404, la persona no existe), `REFERENCIA_INEXISTENTE` (422, el proyecto o el perfil no existe), `SIN_PERMISO` (403), `PROYECTO_FINALIZADO` (409), `MENSAJERIA_NO_ACEPTADA` (422), `SIN_MEDIOS_DE_CONTACTO` (422, la persona pidió avisos externos pero no cargó medios), `DATOS_INVALIDOS` (400).
- **Aviso externo:** si la persona lo eligió, el backend intenta replicar el mensaje por otro medio y lo registra en `envioExterno`, pero hoy el notificador es simulado. La pantalla no promete ningún aviso fuera de la plataforma.
- **X-04** (título y colectivo en el mensaje): abierto en `dev`; la rama `origin/feat/codigo-de-error` lo agrega. Es para la bandeja de quien recibe (pantalla de Nico), no para esta.

## 4. Recorrido

1. Perfil público → «Escribirle a ‹nombre›», o la tarjeta en Buscar personas → «Enviar mensaje» → **Escribir un mensaje**.
2. Elegir el proyecto (si hay uno solo, viene elegido) → elegir el perfil (opcional) → escribir → «Enviar mensaje a ‹nombre›».
3. Al enviar, vuelve al origen (el perfil público o la búsqueda con sus filtros y su página) con un toast.

Desvíos:

- **Cancelar:** vuelve al origen (perfil público o búsqueda, con sus filtros). Si hay texto escrito: «¿Descartar el mensaje?» · «Seguir escribiendo» (foco inicial) · «Descartar el mensaje».
- **Sesión vencida:** el texto queda en `sessionStorage`; `/sesion-vencida`, login y vuelta a esta pantalla con el borrador (D9).
- **Sin proyectos activos o la persona no acepta mensajes:** no se llega (el botón del perfil está deshabilitado). Si se entra por URL, se muestra el estado deshabilitado de abajo.
- **Error de red:** banner con «Reintentar»; el texto no se pierde.

## 5. Estados

Los errores de la API y de la red usan las frases de `src/lib/errores.js`, citadas por su clave. Lo que la ficha agrega y no está en ese módulo va marcado como **propuesta**.

| Estado          | Texto                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Con datos       | Título «Escribirle a ‹nombre›». Bajada: «Lo lee en su bandeja de Código a Voluntad. No puede responderte por la plataforma: si querés que te contacte, contale cómo en el mensaje.» Campos, en este orden: «Desde qué proyecto» (Select) · «Para qué perfil (opcional)» (Select, con la opción «Ninguno en particular») · «Mensaje» (ayuda: «Contale qué hace el proyecto y por qué pensaste en esta persona.») y contador «0 de 1.000 caracteres». En escritorio, a la derecha, la tarjeta de la persona y «Esto es lo que va a ver ‹nombre›» con el mensaje y el proyecto y perfil elegidos |
| Cargando        | Skeleton del formulario mientras llegan la persona y los proyectos. Al enviar: «Enviando mensaje…», y el botón no se puede volver a tocar                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Validación      | «Elegí desde qué proyecto le escribís.» · «Escribí el mensaje antes de enviarlo.» · Más de 1.000: «El mensaje puede tener hasta 1.000 caracteres. Sacale 35.» (el contador se pone en estado de error con texto, no solo con color)                                                                                                                                                                                                                                                                                                                                                           |
| Error de red    | Banner con el título «No pudimos enviar el mensaje» (propuesta), `FRASES.RED` y «Lo que escribiste sigue acá.» (propuesta) · «Reintentar»                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Corte al enviar | Propuesta, porque `FRASES.CORTE_AL_ENVIAR` pide revisar si el cambio ya está y acá no hay dónde revisarlo: «No sabemos si el mensaje llegó. Todavía no hay una lista de mensajes enviados para comprobarlo: si lo volvés a enviar, puede recibirlo dos veces.» · «Enviar de nuevo» · «Volver al perfil»                                                                                                                                                                                                                                                                                       |
| Sin permiso     | 403 al enviar: `FRASES.SIN_PERMISO`, más (propuesta) «Elegí uno de tus proyectos.» Rol equivocado en la ruta: lo resuelve RutaPrivada (ErrorPage `tipo="sin-permiso"`, «Ir al inicio» del rol)                                                                                                                                                                                                                                                                                                                                                                                                |
| No existe       | 404 al cargar: ErrorPage «No encontramos a esta persona» · «Volver a Buscar personas». `REFERENCIA_INEXISTENTE` al enviar: `FRASES_POR_CODIGO.REFERENCIA_INEXISTENTE`                                                                                                                                                                                                                                                                                                                                                                                                                         |
| 409 y 422       | Sin código (hoy): `FRASES.CONFLICTO_SIN_CODIGO` para el 409; un 422 sin código, `FRASES.INESPERADO`. Con código: `FRASES_POR_CODIGO.PROYECTO_FINALIZADO` · `FRASES_POR_CODIGO.MENSAJERIA_NO_ACEPTADA` · `SIN_MEDIOS_DE_CONTACTO`, propuesta (la de `FRASES_POR_CODIGO` le habla a quien edita su perfil, no a quien escribe): «No pudimos enviar el mensaje por un problema en el perfil de ‹nombre›. El mensaje no se envió.»                                                                                                                                                                |
| Éxito           | Toast: «Le enviaste el mensaje a ‹nombre›.» y vuelta al perfil público                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Deshabilitado   | Sin proyectos activos: sin formulario; «Para escribirle necesitás un proyecto activo: el mensaje sale desde uno de tus proyectos.» · «Nuevo proyecto». Persona que no acepta mensajes: «‹nombre› no recibe mensajes por la plataforma.» · «Volver al perfil»                                                                                                                                                                                                                                                                                                                                  |
| Desconocido     | `FRASES.INESPERADO` (N-113), nunca el código ni el `message` crudo                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |

## 6. Accesibilidad

- **Orden del foco:** migas, título, bajada, «Desde qué proyecto», «Para qué perfil», «Mensaje», «Enviar mensaje a ‹nombre›» y «Cancelar». Al cargar, el foco va al título.
- **Columna derecha (escritorio):** va después del formulario en el orden de lectura y del foco, como complemento (`aside` con título); la tarjeta no tiene controles, así que no suma paradas de Tab. Lo que va a ver la persona se actualiza al elegir proyecto y perfil, sin anunciarse.
- **Selects nativos** con etiqueta visible. Al cambiar de proyecto, el Select de perfil se rearma y vuelve a «Ninguno en particular»; el cambio se anuncia con `aria-live="polite"` («3 perfiles en ‹proyecto›»).
- **Contador:** enlazado al área de texto con `aria-describedby`. No anuncia cada tecla: anuncia una vez al quedar 100 caracteres y al pasarse del máximo.
- **Errores:** junto al campo, con `aria-invalid`; si son varios, resumen arriba y el foco va ahí. El error del envío (red, 409, 422) va en un Banner con `role="alert"`.
- **Éxito:** el toast no roba el foco. Al volver al perfil, el foco va a «Escribirle a ‹nombre›»; si el origen es la búsqueda, va al «Enviar mensaje» de la tarjeta de esa persona. Lo mismo al cancelar.
- Controles de 44×44 px o más; el área de texto crece con el contenido y nunca desborda a 320 px.

## Dudas de diseño

1. Decidido el 15/11/2026 (decisión 47): «Desde qué proyecto» y «Para qué perfil» arriba y «Mensaje» abajo (boceto A). En escritorio, a la derecha, la tarjeta de la persona (la de la decisión 45, sin acciones) y qué va a ver. En el celular los Select no abren el teclado, así que no empujan el área de texto debajo de él.
