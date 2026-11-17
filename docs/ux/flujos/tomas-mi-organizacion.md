# Ficha de flujo: Mi organización (edición del colectivo)

Código a Voluntad · grupo 7 · 14/11/2026 · ficha corta (D25) · ítem N-114 del [backlog](../../backlog-nico.md) · la construye Tomás

Ruta: `/organizacion`, desde el menú de cuenta: «Mi organización» ([mapa del sitio](../mapa-sitio.md#colectivo), tarea 23, 2 clics). Backend verificado en `origin/dev` (`1b0ddeb`).

## 1. Para quién y para qué

Quien administra un colectivo, con sesión. Más que nada en escritorio, pero tiene que andar en el celular. Quiere corregir el nombre, el tipo, qué hace el colectivo o su ubicación, que son públicos.

## 2. Patrón

«Mi cuenta» de una tienda, igual que [Mi perfil](tomas-mi-perfil.md): los datos se consultan y se editan en la misma pantalla, con un solo «Guardar cambios» que manda solo lo que cambió.

Componentes: Field, Select, Button, Banner, Toast, Skeleton y ErrorPage. Layout: AccountMenu y la barra del colectivo.

## 3. Endpoints

Todos bajo `/api`, como en los mocks (`src/mocks/escenarios.js`).

| Método y ruta                     | Manda                                                                                                        | Devuelve                                                                                                                                                                            |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /auth/yo`                    | —                                                                                                            | El `colectivoId` y el email de la cuenta (solo se muestra)                                                                                                                          |
| `GET /colectivos/:id`             | —                                                                                                            | `{ id, nombre, descripcion, tipoColectivo, ubicacion: { provincia, municipio, localidad } \| null, alcanceNacional }`. Es público                                                   |
| `GET /provincias`                 | —                                                                                                            | Lista de provincias. 503 si Geo no está disponible                                                                                                                                  |
| `GET /provincias/:id/localidades` | —                                                                                                            | Localidades de la provincia. 404 si no existe. 503 si Geo no está disponible                                                                                                        |
| `PATCH /colectivos/:id`           | Solo lo que cambió: `nombre`, `descripcion`, `tipoColectivo`, `localidadId` (`null` pasa a alcance nacional) | 200 el colectivo con su ubicación. 400 validación, body vacío o localidad inexistente. 401. 403 si el id no es el de la sesión. 503 si cambia la localidad y Geo no está disponible |

- `tipoColectivo`: `FUNDACION`, `ASOCIACION_BARRIAL`, `ONG`, `ASAMBLEA`. Los rótulos salen del módulo de enums (N-112): Fundación, Asociación barrial, ONG, Asamblea.
- **Huecos.** No hay cambio de email ni de contraseña. Varios usuarios por colectivo es un extra sin backend: la pantalla no lo menciona. X-03 no afecta: cada status tiene una sola causa.
- **Verificado el 17/11/2026:** los errores del backend traen `codigo` (X-03) y la pantalla usa la frase de `FRASES_POR_CODIGO`. Donde esta ficha dice «X-03 abierto» o «sin código (hoy)», queda como respaldo para un error que llegue sin código.

## 4. Recorrido con desvíos

1. Abre `/organizacion`. Se piden el colectivo y las provincias; si tiene ubicación, también las localidades de su provincia.
2. Ve dos bloques: «Cuenta» (email, solo lectura) y «El colectivo» (nombre, tipo de organización, qué hace y ubicación).
3. Cambia lo que quiere y toca «Guardar cambios». El botón pasa a «Guardando…».
4. Con 200, la pantalla queda con los datos nuevos y sale el toast.

- Al cambiar de provincia, la localidad se vacía y se piden las nuevas.
- «Sin elegir» en provincia manda `localidadId: null`: el colectivo pasa a alcance nacional. La ayuda lo dice antes de guardar.
- Cambios sin guardar al salir: el navegador pregunta, como en Mi perfil.
- Con un 401 a mitad, rige D9 (borrador en `sessionStorage` y `/sesion-vencida`).
- Una cuenta para colaborar que entra a `/organizacion` no llega a la pantalla: RutaPrivada muestra ErrorPage `tipo="sin-permiso"`, con «Ir al inicio» de su rol.

## 5. Estados

Los errores de la API y de la red usan las frases de `src/lib/errores.js`, citadas por su clave. Lo que la ficha agrega y no está en ese módulo va marcado como **propuesta**.

| Estado               | Texto                                                                                                                                                                                                                                      |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Con datos            | `<h1>` «Mi organización». Bajada: «Estos datos son públicos: los puede ver cualquier persona.» Ayuda de Ubicación: «Si no elegís una localidad, el colectivo figura con alcance nacional.»                                                 |
| Vacío                | No aplica: el colectivo siempre tiene nombre, tipo y descripción. Sin ubicación, el bloque dice «Alcance nacional»                                                                                                                         |
| Cargando             | Skeleton del formulario con `aria-busy`. Localidades: «Cargando localidades…»                                                                                                                                                              |
| Validación           | «Escribí el nombre del colectivo.» · «Elegí qué tipo de organización son.» · «Contá en pocas palabras qué hace el colectivo.» · «Elegí la localidad, o dejá la provincia sin elegir si el colectivo trabaja en todo el país.»              |
| Error de red (carga) | Banner con el título «No pudimos cargar los datos del colectivo» (propuesta) y `FRASES.RED`. Botón «Reintentar»                                                                                                                            |
| Sin datos de Geo     | Junto a Ubicación, propuesta: «No pudimos cargar las localidades. El resto de los datos se puede guardar igual; la ubicación queda como estaba.» Con código, la de `FRASES_POR_CODIGO.SNAPSHOT_NO_DISPONIBLE` reemplaza la primera oración |
| Corte al guardar     | Banner: `FRASES.CORTE_AL_ENVIAR`, más «Tus cambios siguen acá.» (propuesta). Botones «Guardar cambios» y «Volver a cargar los datos»                                                                                                       |
| Sin permiso (403)    | Rol equivocado: lo resuelve RutaPrivada (ErrorPage `tipo="sin-permiso"`, texto genérico, «Ir al inicio» del rol). 403 del `PATCH`: Banner con `FRASES.SIN_PERMISO`                                                                         |
| No existe (404)      | ErrorPage de 404 (N-208). No debería pasar: el id sale de la sesión                                                                                                                                                                        |
| Éxito                | Toast: «Guardaste los cambios de ‹nombre del colectivo›.»                                                                                                                                                                                  |
| Deshabilitado        | Localidad, hasta elegir provincia: «Primero elegí la provincia». Sin cambios: «Guardar cambios» con `aria-disabled` y la nota «Todavía no cambiaste nada.»                                                                                 |
| 409                  | No aplica: este PATCH no responde 409                                                                                                                                                                                                      |

## 6. Accesibilidad

- `<form>` con un `<fieldset>` por bloque. Provincia y Localidad son Select nativos con su `<label>`.
- Al cargar las localidades, una región `aria-live="polite"` dice «Ya podés elegir la localidad.» El foco no se mueve.
- Errores con `aria-invalid` y `aria-describedby`; con varios, resumen arriba con enlaces a cada campo.
- El toast no roba el foco. El Banner de error lleva el foco a su título.
- «Qué hace el colectivo» es un `<textarea>` con su largo visible y un máximo de 2000 caracteres, el mismo que valida el backend.

## Dudas de diseño

Sin dudas de diseño. Sigue el mismo esquema que [Mi perfil](tomas-mi-perfil.md): si su boceto cambia a «Editar» por bloque, esta pantalla lo copia.
