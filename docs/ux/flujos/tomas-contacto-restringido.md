# Ficha de flujo: contacto restringido

Código a Voluntad · grupo 7 · 14/11/2026 · ficha corta (D25) · ítem N-114 del [backlog](../../backlog-nico.md) · la construye Tomás

Caso j del enunciado: los datos de contacto tienen acceso restringido y, sin acceso, **la consulta debe fallar**. No tiene ruta propia: es un bloque que usan [Equipo y contactos](tomas-equipo-y-bajas.md) y [Mi perfil](tomas-mi-perfil.md). En [postulaciones recibidas](tomas-postulaciones-recibidas.md), al aceptar, el contacto lo dibuja PostulanteCard tal cual (decisión 41; el 403 también falla solo en ese bloque, decisión 53): mismo título, mismo orden y mismo nombre del enlace de email que acá, sin la `<dl>`. Backend verificado en `origin/dev` (`1b0ddeb`).

## 1. Para quién y para qué

- **Colectivo:** quiere coordinar con una persona de su equipo. La ve solo mientras esa persona está aceptada en un proyecto **activo** del colectivo.
- **Persona que colabora:** ve sus propios medios para editarlos en Mi perfil.
- Cualquier otro caso es «sin permiso»: postulación pendiente o rechazada, después de la baja, proyecto finalizado, otro colectivo u otra persona.

## 2. Patrón

Datos de envío de un pedido: aparecen recién cuando el pedido se confirmó, y solo para quien lo gestiona. Se muestran como una ficha de lectura con el medio preferido primero.

Componentes: Skeleton, Banner y Button. El bloque es una `<dl>` con estilos de tokens, dentro de la pantalla que lo usa (Equipo y Mi perfil). Postulaciones recibidas usa el de PostulanteCard (decisión 41), así que la `<dl>` se repite en dos pantallas, no en tres: todavía no pasa al catálogo (regla de la sección 3 de los lineamientos).

## 3. Endpoints

| Método y ruta                         | Manda | Devuelve                                                                                                                                                                                                      |
| ------------------------------------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/colaboradoras/:id/contacto` | —     | 200 `{ colaboradoraId, nombreVisible, medioPreferido, mediosDeContacto: [{ tipo, valor }] }`. 400 id mal formado. 401 sin sesión. 403 sin acceso. 404 si la persona no existe (se revisa antes que el acceso) |

- **Regla de acceso** (`colaboradora.service.js`, `puedeVerElContacto`, y `Colaboracion#daAccesoAlContactoA`): la propia persona, o el colectivo dueño de un proyecto **no finalizado** donde la persona tiene una colaboración ACEPTADA. Un ADMIN también recibe 403.
- Es el **único** endpoint que devuelve el valor de los medios. `GET /api/colaboradoras/:id` solo da el tipo. Todos bajo `/api`, como en los mocks (`src/mocks/escenarios.js`).
- `tipo`: `EMAIL`, `WHATSAPP` o `SMS`. Rótulos del módulo de enums (N-112): «Email», «WhatsApp» y «Mensaje de texto (SMS)».
- El id de la persona sale de `colaboradora.id` de la postulación aceptada: antes de aceptar viene `null` y no hay a quién pedirle el contacto.
- X-03 no afecta: el 403 tiene una sola causa.

## 4. Recorrido con desvíos

1. En una tarjeta del equipo (o recién aceptada), el bloque pide el contacto de esa persona.
2. Con 200 muestra el nombre visible, el medio preferido marcado en palabras y los demás medios.
3. El email es un enlace `mailto:`. WhatsApp es un enlace que abre la app (`https://wa.me/‹número›`) y SMS, un enlace `sms:‹número›`; al lado, el número visible y seleccionable, para copiarlo si el enlace no abre (decidido el 14/11/2026).

- El backend guarda el `valor` como texto libre y no valida el formato del número. Decidido (decisión 33): el front limpia el número para armar el enlace, y el número visible va tal como lo cargó la persona. El detalle de la regla, como ya lo hace PostulanteCard (`enlaceDeContacto`): para `wa.me`, solo los dígitos; para `sms:`, los dígitos y el `+`. Si después de limpiar no queda ningún dígito, no hay enlace: solo el texto.

- **403:** falla solo el bloque de contacto de esa persona (decisión 53): se reemplaza por el estado «sin permiso», con un camino de vuelta, y la lista del equipo se vuelve a pedir (la persona pudo darse de baja recién o el proyecto finalizarse). El resto del equipo y sus contactos se siguen viendo; nunca se pasa a una ErrorPage de pantalla completa. Lo mismo en las tarjetas aceptadas de Postulaciones recibidas (PostulanteCard): el mismo aviso en el bloque y el botón «Volver a cargar la lista»; en Equipo y contactos, «Volver a cargar el equipo».
- **401:** rige D9: `/sesion-vencida` (SessionExpiredPage) y regreso.
- **Sin medios:** la persona no cargó ninguno; se dice así, sin inventar otro canal.
- **Error de red:** «Reintentar» dentro del bloque; el resto de la tarjeta sigue usable.
- Nunca se guarda el contacto en `localStorage`, `sessionStorage` ni en la URL. Al perder el acceso, se borra de la caché de consultas.

## 5. Estados

Los errores de la API y de la red usan las frases de `src/lib/errores.js`, citadas por su clave. Lo que la ficha agrega y no está en ese módulo va marcado como **propuesta**.

| Estado            | Texto                                                                                                                                                                                                                                                                                                                                                                                                           |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Con datos         | Título del bloque: «Contacto de ‹nombre›». Medio preferido con el rótulo «Prefiere este medio». WhatsApp: enlace que abre la app (`wa.me/…`) y el número al lado. SMS: enlace `sms:` y el número al lado. Textos decididos el 14/11: «Abrir WhatsApp», «Mandar un SMS» y, en la ayuda, «Si el enlace no abre, copiá el número.». Ayuda: «Usalo solo para coordinar el trabajo en este proyecto.»                |
| Vacío             | «‹nombre› todavía no cargó medios de contacto.»                                                                                                                                                                                                                                                                                                                                                                 |
| Cargando          | Skeleton de dos renglones con `aria-busy` en el bloque                                                                                                                                                                                                                                                                                                                                                          |
| Error de red      | «No pudimos cargar el contacto.» (propuesta) y `FRASES.RED`. Botón «Reintentar»                                                                                                                                                                                                                                                                                                                                 |
| Sin permiso (403) | «No tenés acceso a este contacto.» (propuesta, decisión 53; no usa `FRASES.SIN_PERMISO`, que habla de toda la cuenta), más la explicación (propuesta): «Un colectivo ve el contacto de una persona solo mientras está en el equipo de uno de sus proyectos activos.» Botón «Volver a cargar el equipo» (en Equipo y contactos) o «Volver a cargar la lista» (en la tarjeta aceptada de Postulaciones recibidas) |
| No existe (404)   | «No encontramos a esta persona.» Se vuelve a pedir la lista                                                                                                                                                                                                                                                                                                                                                     |
| Validación        | No aplica: no hay campos                                                                                                                                                                                                                                                                                                                                                                                        |
| Éxito             | No aplica: es una lectura, sin toast                                                                                                                                                                                                                                                                                                                                                                            |
| Deshabilitado     | Pendiente o rechazada: no hay bloque ni botón para pedirlo. La tarjeta no lo repite: lo dice una sola vez la bajada de Postulaciones recibidas («El contacto, recién al aceptarla.»). Proyecto finalizado: «El proyecto está finalizado: ya no se ve el contacto.»                                                                                                                                              |
| 409               | No aplica: este GET no responde 409                                                                                                                                                                                                                                                                                                                                                                             |

## 6. Accesibilidad

- `<section aria-labelledby>` con su `<h4>` «Contacto de ‹nombre›». Los medios, una `<dl>`: `<dt>` el tipo y `<dd>` el valor.
- «Prefiere este medio» va en texto junto al medio, no como un ícono ni un color solo.
- El enlace de email tiene nombre completo: «Escribir a ‹nombre› por email: ‹valor›». Los de WhatsApp y SMS también (decisión 33; PostulanteCard ya los usa): «Abrir WhatsApp para escribirle a ‹nombre› (abre otra app o sitio)» y «Mandar un SMS a ‹nombre›».
- El número queda como texto aparte del enlace, para que se pueda seleccionar sin activar el enlace.
- Cargando, error y sin permiso se anuncian en una región `aria-live="polite"` del bloque, no de la pantalla; el foco no se mueve. Si el 403 llega después de una acción de la persona (por ejemplo, al volver a cargar), el foco va al título del bloque.
- Los valores no se cortan con elipsis: se parten en varias líneas (`overflow-wrap`) para que se lean enteros a 320 px.

## Dudas de diseño

- Decidido el 15/11/2026 (decisión 53): el 403 falla solo en el bloque de contacto de esa persona, con «No tenés acceso a este contacto.», la explicación y «Volver a cargar el equipo» (boceto B). Se extiende a PostulanteCard en Postulaciones recibidas, con «Volver a cargar la lista». Ya no es una ErrorPage «Sin permiso» de toda la pantalla, como decía el mapa del sitio.
- Decidido el 14/11/2026: WhatsApp y SMS van como enlace que abre la app (`wa.me/…`, `sms:`), con el número visible al lado para copiarlo.
