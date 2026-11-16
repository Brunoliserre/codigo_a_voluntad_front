# Maqueta Huerta (iteración 2)

Copia de la maqueta navegable que sirve de referencia visual y de comportamiento para el front en React. Es HTML, CSS y JavaScript estático: sin build, sin backend y sin servicios externos (las fuentes están autoalojadas). Todos los datos son de ejemplo y ningún envío guarda nada.

- **Origen:** repo de maquetas de Nico (`codigo-a-voluntad-maquetas`), rama `iter2/cierre`, commit `4dd98bb` (14/11/2026).
- **No se edita acá.** Si la maqueta cambia, se vuelve a copiar desde el origen y se actualiza el commit de arriba. Por eso esta carpeta está excluida de Prettier y ESLint.
- **Decisiones:** el registro con alternativas, motivo y costo está en [`../ux/decisiones-maqueta.md`](../ux/decisiones-maqueta.md); los lineamientos y el mapa del sitio, en la misma carpeta. [`DECISIONES.md`](DECISIONES.md) y [`CONTENIDO.md`](CONTENIDO.md) son las copias del origen: lo vigente de Huerta y los textos y datos de ejemplo. Las menciones a las otras direcciones (`a1-patio`, `b-tecnica`, etc.) se refieren al repo de origen y no están copiadas.

## Cómo abrirla

- Doble clic en [`index.html`](index.html), que lista las pantallas y los bocetos.
- O servir la carpeta: `python3 -m http.server 8000 -d docs/maqueta` y abrir http://localhost:8000/. Conviene para medir con herramientas: bajo `file://` algunas reportan errores de CORS que no existen.

Los enlaces «Volver al comparador» de las pantallas llevan a ese `index.html`.

## Pantallas y estados

Sin parámetros se ve el estado por defecto, con datos. Los demás estados se abren por la dirección; la mayoría de las pantallas tienen además una línea «Estados de la maqueta» al pie.

| Pantalla | Archivo | Estados por URL |
| --- | --- | --- |
| Portada | `a2-huerta/landing.html` | — |
| Explorar | `a2-huerta/explorar.html` | `?cargando=1`, `?q=ushuaia` (sin resultados), `?abierta=1`, `?perfil=front&perfil=back` |
| Proyecto | `a2-huerta/proyecto.html` | `?estado=cerrada`, `vacio`, `cargando`, `error`, `no-existe`. Secciones en el celular: `#perfiles`, `#equipo`, `#avance` |
| Mi actividad | `a2-huerta/mi-actividad.html` | Pestañas: `#tab-postulaciones`, `#tab-colaboraciones`, `#tab-mensajes` |
| Gestionar proyecto | `a2-huerta/gestionar-proyecto.html` | Pestañas: `#tab-perfiles`, `#tab-postulaciones`, `#tab-equipo`, `#tab-avance` |
| Ingresar | `a2-huerta/ingresar.html` | `?estado=error`, `cargando`, `credenciales`; `?motivo=sesion-vencida&volver=gestionar-proyecto.html` |
| Crear cuenta | `a2-huerta/crear-cuenta.html` | `?rol=colaboradora` o `colectivo`; con rol, `&estado=error`, `cargando`, `conflicto` |
| Postularme | `a2-huerta/postularme.html` | `?perfil=back-end`, `front-end` (cupo completo), `diseno`; `?estado=cargando`, `error`, `sin-permiso` (con `&sesion=colectivo`), `conflicto` (con `&motivo=en-curso`, `rechazada`, `baja`, `cerrada`, `finalizado` o `habilidades`), `vacio`; `?anonima=1` |

Para recorrer con sesión: en Ingresar, `lucia.benitez@ejemplo.org` entra como persona que colabora y `lospibesdelsur@ejemplo.org` como colectivo, con cualquier contraseña.

## Qué hay en la carpeta

```
index.html          índice de pantallas y bocetos
a2-huerta/
  *.html            las ocho pantallas
  estilos.css       todos los estilos, con tokens en :root
  huerta.js         comportamiento propio de Huerta (un init por pantalla)
  fuentes/          Bricolage Grotesque y Figtree en woff2, con licencia
  bocetos/          A/B de la ronda 2 (navegación móvil, página de proyecto, color de «Aceptar»), con capturas
shared/app.js       JavaScript compartido: tema, pestañas, filtros, avisos, cupos y diálogos
CONTENIDO.md        textos y datos de ejemplo vigentes
DECISIONES.md       decisiones vigentes de Huerta y pendientes
```

Pendientes que dependen del backend (detalle en `DECISIONES.md`, §I.6): qué ve el colectivo de una postulación anónima, «Eliminar proyecto» sin endpoint y logros porcentuales en la API contra cumplido o pendiente en la maqueta.
