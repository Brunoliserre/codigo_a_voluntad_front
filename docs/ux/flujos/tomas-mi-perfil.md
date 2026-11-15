# Ficha de flujo: Mi perfil (edición de la persona que colabora)

Código a Voluntad · grupo 7 · 14/11/2026 · ficha corta (D25) · ítem N-114 del [backlog](../../backlog-nico.md) · la construye Tomás

Ruta: `/perfil`, desde el menú de cuenta: «Mi perfil» ([mapa del sitio](../mapa-sitio.md#persona-colaboradora), tarea 15, 2 clics). Backend verificado en `origin/dev` (`1b0ddeb`).

## 1. Para quién y para qué

Persona que colabora, con sesión. Celular o escritorio. Quiere corregir cómo la ven los colectivos (alias o nombre, presentación, habilidades) y decidir por dónde la contactan. Consulta y edita en la misma pantalla.

## 2. Patrón

«Mi cuenta» de una tienda: datos agrupados en bloques, cada uno con lo que es público y lo que no. Un solo formulario con los cuatro bloques abiertos y un «Guardar cambios» al final (decisión 57), que manda solo lo que cambió. Los medios de contacto son tres campos fijos, como en el registro (decisión 58).

Componentes: Field, Select, Checkbox, Button, Banner, Toast, Skeleton y ErrorPage. Sin Breadcrumbs: la pantalla está a un nivel. Layout: AccountMenu y la barra del rol.

## 3. Endpoints

Todos bajo `/api`, como en los mocks (`src/mocks/escenarios.js`).

| Método y ruta                     | Manda                                                                                                                                                                                                                                                                                                  | Devuelve                                                                                                                                                                                                     |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GET /auth/yo`                    | —                                                                                                                                                                                                                                                                                                      | El `colaboradoraId` y el email de la cuenta (solo se muestra)                                                                                                                                                |
| `GET /colaboradoras/:id`          | —                                                                                                                                                                                                                                                                                                      | Perfil **público**: nombre, apellido, alias, `nombreVisible`, GitHub, GitLab, presentación, pronombres, habilidades, preferencias, el **tipo** de cada medio (sin el valor) y sus colaboraciones no anónimas |
| `GET /colaboradoras/:id/contacto` | —                                                                                                                                                                                                                                                                                                      | Los valores de sus medios de contacto. Ver la [ficha de contacto](tomas-contacto-restringido.md)                                                                                                             |
| `GET /habilidades`                | —                                                                                                                                                                                                                                                                                                      | La lista para elegir                                                                                                                                                                                         |
| `PATCH /colaboradoras/:id`        | Solo lo que cambió: `nombre`, `apellido`, `nickname`, `cuentaGithub`, `cuentaGitlab`, `presentacion` (`null` borra), `pronombres`, `habilidadIds`, `mediosDeContacto` (las listas se reemplazan enteras), `aceptaMensajesInternos`, `aceptaNotificacionesExternas`, `medioPreferido` (`null` lo borra) | 200 el perfil actualizado. 400 validación, body vacío o habilidad inexistente. 401. 403 si el id no es el de la sesión. 422 por las reglas entre campos (abajo)                                              |

- **422, una causa por regla:** queda sin alias ni nombre y apellido; avisos externos sin aceptar mensajes internos; avisos externos sin ningún medio; medio preferido que no está cargado. El front valida lo mismo antes de enviar.
- **Un medio de contacto por tipo (decisión 58): dependencia nueva de backend** (Tomás, sin id todavía en el backlog). Hoy `mediosDeContacto` acepta dos medios del mismo tipo; tiene que rechazarlos con 422. Mientras el backend los acepte, el front muestra el primero de cada tipo en su campo y avisa antes de guardar que hay uno de más (ver «Estados»); como las listas se reemplazan enteras, guardar quita los repetidos.
- **Huecos.** No hay endpoint para cambiar el email ni la contraseña, ni para borrar la cuenta: la pantalla no los ofrece. X-03 abierto: hoy los cuatro 422 llegan sin código y no se distinguen; el front los evita validando antes y, si llega uno, muestra la frase general de abajo. Con código, la de cada uno: `SIN_IDENTIFICACION`, `CONSENTIMIENTO_INCONSISTENTE`, `SIN_MEDIOS_DE_CONTACTO` y `MEDIO_PREFERIDO_NO_REGISTRADO` en `FRASES_POR_CODIGO`.

## 4. Recorrido con desvíos

1. Abre `/perfil`. Se piden `GET /colaboradoras/:id`, su contacto y las habilidades.
2. Ve cuatro bloques: «Cuenta» (email, solo lectura), «Tu perfil público» (alias, nombre, apellido, pronombres, presentación, usuario de GitHub, usuario de GitLab), «Habilidades» y «Mensajes y contacto» (con los tres medios: «Email de contacto», «WhatsApp» y «Teléfono para SMS», cada uno opcional, y el medio preferido).
3. Cambia lo que quiere en cualquier bloque y toca «Guardar cambios», un solo botón al final de la pantalla (en el celular puede quedar fijo abajo si queda lejos). El botón pasa a «Guardando…».
4. Con 200 la pantalla queda con los datos nuevos y sale el toast.

- Sin cambios, «Guardar cambios» empieza con `aria-disabled`, no manda nada y dice por qué (abajo). Hay un solo `PATCH`, un solo aviso de salida y un solo borrador para toda la pantalla.
- **Medios repetidos (mientras el backend los acepte):** si el perfil trae dos o más del mismo tipo, cada campo muestra el primero y un aviso (no es un error) dice cuántos hay de más; al guardar, solo queda el primero de cada tipo.
- GitHub y GitLab se editan como usuario, igual que en el registro: el perfil público arma el enlace y, si se pega la dirección entera, el front la recorta al usuario antes de guardar (decisión 30). El detalle de la regla es el del [registro](tomas-login-registro.md#3-endpoints).
- Un medio de WhatsApp o SMS se carga con el número tal como se escribe. Al colectivo le llega como enlace que abre la app y con el número al lado ([ficha de contacto](tomas-contacto-restringido.md)).
- Si sale de la pantalla con cambios sin guardar, el navegador pregunta antes (`beforeunload` y el bloqueo de navegación de react-router).
- Con un 401 a mitad, rige D9: se guarda el borrador en `sessionStorage`, va a `/sesion-vencida` (SessionExpiredPage) y al volver lo repone.
- Una cuenta de colectivo que entra a `/perfil` no llega a la pantalla: RutaPrivada muestra ErrorPage `tipo="sin-permiso"`, con «Ir al inicio» de su rol.

## 5. Estados

Los errores de la API y de la red usan las frases de `src/lib/errores.js`, citadas por su clave. Lo que la ficha agrega y no está en ese módulo va marcado como **propuesta**.

| Estado               | Texto                                                                                                                                                                                                                                                                                                                                                     |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Con datos            | `<h1>` «Mi perfil». Bajada del bloque público: «Esto es público: lo puede ver cualquier persona que entre a tu perfil.» Bajada de contacto: «Tus medios de contacto los ve un colectivo solo mientras formás parte del equipo de uno de sus proyectos.» Ayuda de GitHub y GitLab: «Solo tu usuario, sin la dirección.»                                    |
| Vacío                | No hay perfil vacío: siempre tiene alias o nombre. Sin habilidades: «Todavía no marcaste habilidades. Ayudan a los colectivos a encontrarte.» Sin medios: los tres campos vacíos y, arriba de ellos, «Todavía no cargaste medios de contacto.»                                                                                                            |
| Cargando             | Skeleton de los cuatro bloques, con `aria-busy` en el formulario                                                                                                                                                                                                                                                                                          |
| Validación           | Los textos del registro, campo por campo (ver [ingresar y crear cuenta](tomas-login-registro.md#5-estados)). Más: «El medio preferido tiene que ser uno de los que cargaste.» Con dos o más, resumen «Revisá estos datos antes de guardar»                                                                                                                |
| 422 que se escapó    | Sin código (hoy), Banner, propuesta: «No pudimos guardar los cambios. Revisá el alias o el nombre, los medios de contacto y las preferencias de avisos.» Con código, la frase de `FRASES_POR_CODIGO`                                                                                                                                                      |
| Error de red (carga) | Banner con el título «No pudimos cargar tu perfil» (propuesta) y `FRASES.RED`. Botón «Reintentar»                                                                                                                                                                                                                                                         |
| Corte al guardar     | Banner: `FRASES.CORTE_AL_ENVIAR`, más «Tus cambios siguen acá.» (propuesta). Botones «Guardar cambios» y «Volver a cargar el perfil»                                                                                                                                                                                                                      |
| Sin permiso (403)    | Rol equivocado: lo resuelve RutaPrivada (ErrorPage `tipo="sin-permiso"`, texto genérico, «Ir al inicio» del rol). 403 del `PATCH` (id que no es el de la sesión): Banner con `FRASES.SIN_PERMISO`                                                                                                                                                         |
| No existe (404)      | ErrorPage de 404 (N-208). No debería pasar: el id sale de la sesión                                                                                                                                                                                                                                                                                       |
| Medios repetidos     | Propuesta, mientras el backend acepte dos del mismo tipo: aviso junto al campo, enlazado con `aria-describedby`: «Tenías más de un WhatsApp cargado. Al guardar, queda solo el primero.» (con «Email de contacto» o «Teléfono para SMS» según el tipo). Si hay más de un tipo repetido, un Banner chico antes del botón lo resume. No bloquea el guardado |
| Éxito                | Toast: «Guardaste los cambios de tu perfil.»                                                                                                                                                                                                                                                                                                              |
| Deshabilitado        | «Prefiero que los avisos también lleguen a mis medios de contacto»: con `aria-disabled` hasta aceptar los mensajes y cargar un medio, con la nota «Para marcarla hace falta aceptar los mensajes en la plataforma y cargar al menos un medio.» Sin cambios: «Guardar cambios» empieza con `aria-disabled` y la nota «Todavía no cambiaste nada.»          |
| 409                  | No aplica: este PATCH no responde 409                                                                                                                                                                                                                                                                                                                     |

## 6. Accesibilidad

- Cada bloque es un `<fieldset>` con su `<legend>`. Las habilidades, una lista de Checkbox dentro de su `<fieldset>`.
- Medios de contacto: tres Field con etiqueta visible («Email de contacto», «WhatsApp», «Teléfono para SMS»), sin botones de agregar ni quitar: para quitar uno se vacía el campo. El aviso de medio repetido se lee con el campo (`aria-describedby`).
- Errores con `aria-invalid` y `aria-describedby`. Con uno, el foco va al campo; con varios, al resumen.
- El toast no roba el foco: queda en «Guardar cambios». Un Banner de error lleva el foco a su título.
- Lo deshabilitado sigue en el orden de Tab (`aria-disabled`) y su nota está enlazada con `aria-describedby`.

## Dudas de diseño

- Decidido el 15/11/2026 (decisión 57): un solo formulario con los bloques abiertos y un «Guardar cambios» al final, con `aria-disabled` y «Todavía no cambiaste nada.» mientras no haya cambios (boceto A).
- Decidido el 15/11/2026 (decisión 58): tres campos fijos, «Email de contacto», «WhatsApp» y «Teléfono para SMS», a lo sumo un medio por tipo (boceto B). Mientras el backend acepte repetidos, el front muestra el primero de cada tipo y avisa antes de guardar. Dependencia nueva de backend: rechazar dos medios del mismo tipo con 422.
