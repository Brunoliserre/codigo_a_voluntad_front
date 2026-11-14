# Ficha de flujo: contacto restringido

Código a Voluntad · grupo 7 · 14/11/2026 · ficha corta (D25) · ítem N-114 del [backlog](../../backlog-nico.md) · la construye Tomás

Caso j del enunciado: los datos de contacto tienen acceso restringido y, sin acceso, **la consulta debe fallar**. No tiene ruta propia: es un bloque que usan [Equipo y contactos](tomas-equipo-y-bajas.md), [postulaciones recibidas](tomas-postulaciones-recibidas.md) (al aceptar) y [Mi perfil](tomas-mi-perfil.md). Backend verificado en `origin/dev` (`1b0ddeb`).

## 1. Para quién y para qué

- **Colectivo:** quiere coordinar con una persona de su equipo. La ve solo mientras esa persona está aceptada en un proyecto **activo** del colectivo.
- **Persona que colabora:** ve sus propios medios para editarlos en Mi perfil.
- Cualquier otro caso es «sin permiso»: postulación pendiente o rechazada, después de la baja, proyecto finalizado, otro colectivo u otra persona.

## 2. Patrón

Datos de envío de un pedido: aparecen recién cuando el pedido se confirmó, y solo para quien lo gestiona. Se muestran como una ficha de lectura con el medio preferido primero.

Componentes: Skeleton, Banner y Button. El bloque es una `<dl>` con estilos de tokens, dentro de la pantalla que lo usa; si se repite en tres pantallas, pasa al catálogo como componente (regla de la sección 3 de los lineamientos).

## 3. Endpoints

| Método y ruta                     | Manda | Devuelve                                                                                                                                                                                                      |
| --------------------------------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /colaboradoras/:id/contacto` | —     | 200 `{ colaboradoraId, nombreVisible, medioPreferido, mediosDeContacto: [{ tipo, valor }] }`. 400 id mal formado. 401 sin sesión. 403 sin acceso. 404 si la persona no existe (se revisa antes que el acceso) |

- **Regla de acceso** (`colaboradora.service.js`, `puedeVerElContacto`, y `Colaboracion#daAccesoAlContactoA`): la propia persona, o el colectivo dueño de un proyecto **no finalizado** donde la persona tiene una colaboración ACEPTADA. Un ADMIN también recibe 403.
- Es el **único** endpoint que devuelve el valor de los medios. `GET /colaboradoras/:id` solo da el tipo.
- `tipo`: `EMAIL`, `WHATSAPP` o `SMS`. Rótulos del módulo de enums (N-112): Email, WhatsApp, SMS.
- El id de la persona sale de `colaboradora.id` de la postulación aceptada: antes de aceptar viene `null` y no hay a quién pedirle el contacto.
- X-03 no afecta: el 403 tiene una sola causa.

## 4. Recorrido con desvíos

1. En una tarjeta del equipo (o recién aceptada), el bloque pide el contacto de esa persona.
2. Con 200 muestra el nombre visible, el medio preferido marcado en palabras y los demás medios.
3. El email es un enlace `mailto:`; WhatsApp y SMS, texto seleccionable.

- **403:** el bloque se reemplaza por el estado «sin permiso», con un camino de vuelta, y la lista del equipo se vuelve a pedir (la persona pudo darse de baja recién o el proyecto finalizarse).
- **401:** rige D9, sesión vencida y regreso.
- **Sin medios:** la persona no cargó ninguno; se dice así, sin inventar otro canal.
- **Error de red:** «Reintentar» dentro del bloque; el resto de la tarjeta sigue usable.
- Nunca se guarda el contacto en `localStorage`, `sessionStorage` ni en la URL. Al perder el acceso, se borra de la caché de consultas.

## 5. Estados

| Estado            | Texto                                                                                                                                                                                                   |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Con datos         | Título del bloque: «Contacto de ‹nombre›». Medio preferido con el rótulo «Prefiere este medio». Ayuda: «Usalo solo para coordinar el trabajo en este proyecto.»                                         |
| Vacío             | «‹nombre› todavía no cargó medios de contacto.»                                                                                                                                                         |
| Cargando          | Skeleton de dos renglones con `aria-busy` en el bloque                                                                                                                                                  |
| Error de red      | «No pudimos cargar el contacto. Revisá la conexión y probá de nuevo.» Botón «Reintentar»                                                                                                                |
| Sin permiso (403) | «No tenés acceso a este contacto. Un colectivo ve el contacto de una persona solo mientras está en el equipo de uno de sus proyectos activos.» Botón «Volver a cargar el equipo»                        |
| No existe (404)   | «No encontramos a esta persona.» Se vuelve a pedir la lista                                                                                                                                             |
| Validación        | No aplica: no hay campos                                                                                                                                                                                |
| Éxito             | No aplica: es una lectura, sin toast                                                                                                                                                                    |
| Deshabilitado     | Pendiente o rechazada: no hay bloque ni botón para pedirlo; la tarjeta dice «El contacto se ve al aceptar la postulación.» Proyecto finalizado: «El proyecto está finalizado: ya no se ve el contacto.» |
| 409               | No aplica: este GET no responde 409                                                                                                                                                                     |

## 6. Accesibilidad

- `<section aria-labelledby>` con su `<h4>` «Contacto de ‹nombre›». Los medios, una `<dl>`: `<dt>` el tipo y `<dd>` el valor.
- «Prefiere este medio» va en texto junto al medio, no como un ícono ni un color solo.
- El enlace de email tiene nombre completo: «Escribir a ‹nombre› por email: ‹valor›».
- Cargando, error y sin permiso se anuncian en una región `aria-live="polite"` del bloque; el foco no se mueve. Si el 403 llega después de una acción de la persona (por ejemplo, al volver a cargar), el foco va al título del bloque.
- Los valores no se cortan con elipsis: se parten en varias líneas (`overflow-wrap`) para que se lean enteros a 320 px.

## Dudas de diseño

- **403 en el bloque o en la pantalla.** El [mapa del sitio](../mapa-sitio.md#colectivo) dice que sin acceso «la pantalla falla con Sin permiso (403)». Esta ficha propone que falle solo el bloque, para no tapar al resto del equipo. Hace falta decidirlo con un boceto de la tarjeta en los dos casos.
- **Enlaces de acción.** ¿WhatsApp y SMS van como enlaces (`https://wa.me/…`, `sms:`) o como texto para copiar? El backend no valida el formato del número, así que un enlace puede no abrir.
