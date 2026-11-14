# Ficha de flujo: ingresar y crear cuenta

Código a Voluntad · grupo 7 · 14/11/2026 · ficha corta (D25) · ítem N-114 del [backlog](../../backlog-nico.md) · la construye Tomás, junto con la sesión del front (X-09)

Rutas: `/ingresar`, `/registro` y `/registro/:rol` (`colaboradora` o `colectivo`), del [mapa del sitio](../mapa-sitio.md#rutas). Backend verificado en `origin/dev` (`1b0ddeb`).

## 1. Para quién y para qué

- **Ingresar:** cualquier persona con cuenta, sin sesión. Celular o escritorio. Quiere llegar a lo que tiene pendiente: Mis postulaciones o Mis proyectos (D28). También llega acá desde una ruta privada o cuando venció la sesión (D9), y quiere volver a donde estaba.
- **Crear cuenta:** quien todavía no tiene. Elige el lado (colaborar o sumar un colectivo) y completa tres pasos cortos (D20). Al terminar queda con la sesión iniciada.

## 2. Patrón

Cuenta de tienda (lineamientos, sección 2): elección de rol antes del formulario, etiquetas visibles y errores junto al campo. El registro es un checkout corto: Stepper de 3 pasos con resumen final (D20).

Componentes: Field, Select, Checkbox, Button, Banner, Stepper, Toast. Layout: cabecera sin sesión; al ingresar, AccountMenu y la barra del rol.

## 3. Endpoints

Todos bajo `/api`. La sesión viaja en la cookie httpOnly `token`, que dura una hora (B9): el front nunca la lee.

| Método y ruta                                        | Manda                                                                                                                                                                      | Devuelve                                                                                                                       |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `POST /auth/login`                                   | `{ email, password }`                                                                                                                                                      | 200 `{ id, email, rol, colectivoId, colaboradoraId }` y la cookie. 400 validación. 401 email o contraseña (mismo caso los dos) |
| `GET /auth/yo`                                       | —                                                                                                                                                                          | 200 el mismo usuario. 401 sin sesión o vencida. Se llama al cargar la app (X-09)                                               |
| `POST /auth/logout`                                  | —                                                                                                                                                                          | 204, siempre                                                                                                                   |
| `POST /auth/registro`                                | `{ tipo: 'COLABORADORA', email, password, colaboradora: {…} }` o `{ tipo: 'COLECTIVO', email, password, colectivo: { nombre, descripcion, tipoColectivo, localidadId? } }` | 201 el usuario y la cookie. 400 validación (también habilidad o localidad inexistente). 409 email en uso. 503 sin datos de Geo |
| `GET /habilidades`                                   | —                                                                                                                                                                          | Lista `{ id, titulo, codigo, descripcion }` para el paso 2 de quien colabora                                                   |
| `GET /provincias`, `GET /provincias/:id/localidades` | —                                                                                                                                                                          | Listas para la ubicación del colectivo. 503 si Geo no está disponible                                                          |

- Contraseña: de 8 a 128 caracteres. El email se guarda en minúsculas.
- La persona que colabora se identifica con un alias, o con nombre y apellido. Para marcar los avisos externos hace falta aceptar los mensajes internos y cargar un medio de contacto; el medio preferido tiene que ser uno cargado. El backend rechaza cada caso con 400.
- **Huecos.** B6 (bloque 0 de Tomás, sin X asignado): dos registros simultáneos con el mismo email dan 500 y dejan un perfil huérfano. X-03: sin código estable, el front decide por el status; acá alcanza, porque cada status tiene una sola causa. No hay cambio de email ni de contraseña en ningún endpoint.

## 4. Recorrido con desvíos

**Ingresar**

1. Llega a `/ingresar` desde «Ingresar» en la cabecera, o redirigida desde una ruta privada con `?volver=<ruta>`.
2. Completa Email y Contraseña y toca «Ingresar». El botón pasa a «Ingresando…».
3. Con 200 va a `volver`, si es una ruta interna del sitio, o al inicio de su rol: `/mi-actividad/postulaciones` o `/mis-proyectos`.

- Con 401, se queda en la pantalla con el Banner de datos que no coinciden. Lo escrito queda, menos la contraseña.
- Sin conexión, Banner con «Reintentar». Lo escrito queda.
- Si ya tiene sesión, `/ingresar` redirige al inicio del rol.
- **Sesión vencida (D9):** un 401 en cualquier pedido con sesión lleva a `/sesion-vencida` (N-208, de Nico) con la ruta de origen. Antes, el formulario abierto guarda lo escrito en `sessionStorage`. Desde ahí se vuelve a `/ingresar` y, al ingresar, a la ruta de origen con el borrador repuesto.

**Crear cuenta**

1. `/registro`: elige «Sumarme para colaborar» o «Sumar mi colectivo», y va a `/registro/colaboradora` o `/registro/colectivo`.
2. Paso 1 de 3, «Tu cuenta»: email y contraseña. «Siguiente: tu perfil» o «Siguiente: el colectivo».
3. Paso 2 de 3. Quien colabora: alias o nombre y apellido, pronombres, presentación, habilidades, GitHub, GitLab, y mensajes y contacto. El colectivo: nombre, tipo de organización, qué hace y ubicación opcional. «Siguiente: revisar».
4. Paso 3 de 3, «Revisá y creá»: resumen por bloque, cada uno con «Editar…», y «Crear la cuenta». El botón pasa a «Creando la cuenta…».
5. Con 201 queda con la sesión iniciada y llega al inicio de su rol, con el toast de éxito.

- Cada paso valida antes de seguir. «Atrás» y «Elegir otro rol» conservan lo escrito.
- Con 409, vuelve al paso 1 con el error en Email y el enlace «Ingresar con ese email».
- Con un 400 que nombra un campo, vuelve al paso de ese campo con el error junto a él.
- Si se corta la conexión al enviar, no se sabe si la cuenta se creó: Banner con «Volver a intentar» y «Probar ingresar».

## 5. Estados

| Estado                 | Texto                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Con datos (ingresar)   | Título «Ingresar». Bajada «Con el email y la contraseña de tu cuenta.» Pie: «¿Todavía no tenés cuenta? Crear cuenta»                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Con datos (elegir rol) | «Crear tu cuenta». «Primero, elegí desde qué lado te sumás. Después son tres pasos cortos.» Opciones «Quiero colaborar» y «Quiero sumar un colectivo»                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Cargando               | Botón ocupado: «Ingresando…» o «Creando la cuenta…». Localidades: «Cargando localidades…»                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Validación             | «Escribí tu email.» · «Escribí el email completo, por ejemplo nombre@ejemplo.com.» · «Escribí tu contraseña.» · «La contraseña tiene que tener al menos 8 caracteres.» · «Completá un alias, o tu nombre y tu apellido.» · «Escribí el nombre del colectivo.» · «Elegí qué tipo de organización son.» · «Contá en pocas palabras qué hace el colectivo.» · «Para guardar esta preferencia, marcá también «Quiero recibir mensajes de los colectivos en la plataforma».» · «Para guardar esta preferencia, cargá al menos un medio de contacto.» Con dos errores o más, resumen arriba: «Revisá estos datos antes de seguir» |
| 401 al ingresar        | Banner: «El email o la contraseña no coinciden. Revisá los dos datos y probá de nuevo.»                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| 409 al crear           | Junto a Email: «Ya hay una cuenta con este email. Si es tuya, ingresá con ella; si no, usá otro email.» Enlace «Ingresar con ese email»                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Error de red           | Banner: «No pudimos conectarnos con el servidor. Puede ser la conexión o el servidor, que a veces tarda en arrancar. Lo que escribiste sigue acá.» Botón «Reintentar»                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Corte al crear         | Banner: «No sabemos si la cuenta se creó. Se cortó la conexión mientras la enviábamos. Tus datos siguen acá. Antes de volver a intentar, probá ingresar con ese email: si entra, la cuenta ya está creada.»                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Sin datos de Geo (503) | Junto a Ubicación: «No pudimos cargar las localidades. Podés seguir sin ubicación: el colectivo figura con alcance nacional.»                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Error inesperado (500) | Banner con la frase de error inesperado del módulo de textos (N-113). Nunca el mensaje del servidor                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Sesión vencida         | En `/ingresar`, arriba: «Tu sesión venció. Por seguridad, las sesiones se cierran pasado un tiempo. Ingresá de nuevo para seguir.» Solo con ruta de origen agrega «Ingresá de nuevo y volvés a ‹página›.»                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Éxito                  | Ingresar: sin toast, la pantalla de llegada alcanza. Crear: toast «Creaste tu cuenta.»                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Deshabilitado          | Localidad, hasta elegir provincia: «Primero elegí la provincia». Ningún botón de envío se deshabilita: valida al tocarlo y dice qué falta                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Sin permiso, no existe | No aplican: son rutas públicas. `/registro/<otro>` cae en la 404                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |

## 6. Accesibilidad

- `<form>` real con `<label>` en cada campo y `autocomplete`: `email`, `current-password` al ingresar y `new-password` al crear.
- «Mostrar contraseña» es un `<button>` con `aria-pressed`. No cambia el foco.
- Un error de campo va con `aria-invalid` y `aria-describedby` hacia su texto. Con un solo error, el foco va al campo; con dos o más, al resumen, que enlaza a cada campo.
- Banner de error con `role="alert"`. El aviso de sesión vencida, no: se lee primero porque va antes del formulario.
- Stepper: «Paso N de 3: ‹nombre›» en el `<h2>` del paso, con `aria-current="step"` en la lista. Al cambiar de paso, el foco va a ese título.
- Elegir rol: dos enlaces reales, cada uno con su título y su bajada dentro del nombre accesible.
- Al llegar al inicio después de ingresar, el foco va al `<h1>` de la página.

## Dudas de diseño

- **Los pasos no cambian la URL** (mapa del sitio). El «atrás» del navegador saca del registro en lugar de volver un paso. ¿Se acepta, con el borrador en `sessionStorage`, o cada paso va en la URL (`?paso=2`)?
- **Cuenta de administración.** El backend tiene el rol `ADMIN`, pero el mapa no le da inicio. ¿A dónde va después de ingresar?
