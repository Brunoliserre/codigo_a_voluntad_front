# Lineamientos para la segunda iteración de la maqueta

Código a Voluntad · grupo 7 · 13/11/2026 · responsable: Nico (bloque 0 de la [review de E3](../review-entrega-3.md#división-de-trabajo-sugerida))

## Para qué sirve este documento

La segunda iteración de la maqueta Huerta tiene tres objetivos: dibujar las pantallas que faltan (cubre 5 de unas 20), resolver los hallazgos U1 a U11 y pasar los textos a voz neutra. Este documento junta en un solo lugar los criterios para hacerlo y para revisar después las pantallas de Tomás y Bruno.

Fuentes, de mayor a menor autoridad:

| Fuente                                                                                            | Qué aporta                                                                                        | Peso                                                |
| ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| Enunciado del TP, págs. 7 y 8                                                                     | Pantallas mínimas, «Lineamientos de UI», entregables de E3                                        | **Obligatorio**: es lo que se evalúa                |
| Clases de DDSW: «Clase 9 - Intro a front» y «Clase 10 - UI»                                       | Accesibilidad (Ley 26.653, WAVE, ARIA), componentización, flujo de datos en React                 | Criterio de la cátedra                              |
| DonaTrack (DSI), `docs/interfaz/`                                                                 | Método de trabajo, catálogo de componentes con su patrón, reglas de estados y de textos, revisión | Buenas prácticas probadas; se adaptan, no se copian |
| Material «Introducción al diseño UX/UI 2026» resumido en DonaTrack (`criterios-catedra-ux-ui.md`) | Morville, Nielsen, arquitectura de la información, lenguaje visual                                | Marco teórico para la justificación escrita         |

Del material de DDSW, lo importante: la cátedra casi no da teoría de UX. La «Clase 10 - UI» trata sobre arquitectura de front y React, no sobre diseño. Lo que se evalúa es el enunciado. La teoría de la otra materia sirve para **diseñar bien y para argumentar** el cumplimiento de los requerimientos no funcionales en la justificación escrita.

---

## 1. Lo que exige la cátedra

### 1.1 Lineamientos de UI del enunciado (pág. 8)

Cada lineamiento se baja a una regla que se puede comprobar en la maqueta.

| Lineamiento                                                                                      | Regla concreta para la maqueta                                                                                                                    | Cómo se comprueba                                  |
| ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| **Interfaz intuitiva**: navegación coherente, lo principal «en pocos clics»                      | Lo principal de cada rol a 3 clics o menos desde su inicio. Máximo 3 niveles de profundidad                                                       | Tabla de clics por tarea (sección 7)               |
| **Aprendizaje rápido**: patrones de **ecommerce**, textos que guíen cada paso                    | Cada pantalla nombra el patrón de ecommerce que sigue (sección 2)                                                                                 | Columna «patrón» de cada pantalla                  |
| **Feedback visual**: error y confirmación en cada interacción relevante; **loaders y skeletons** | Toda acción tiene un texto de éxito y uno de error. Toda espera de más de 300 ms muestra un esqueleto o un indicador                              | Tabla de estados por pantalla (sección 4)          |
| **Responsive**: completamente funcional en desktop, tableta y móvil                              | Sin desborde entre 320 y 1920 px. La acción principal se ve sin scroll a 360×640                                                                  | Chequeo automático (sección 8)                     |
| **Accesibilidad**: contraste, **ARIA**, **teclado**, textos y botones grandes en móvil           | Contraste AA. HTML semántico primero y ARIA solo donde no alcance (Clase 9). Todo operable con teclado. Controles de 44×44 px o más (objetivo 48) | axe y WAVE, recorrido con teclado                  |
| **Consistencia**: estilos, colores y tipografías homogéneos; componentes reutilizables           | Solo tokens. Cada pieza repetida es un componente del catálogo                                                                                    | Sin colores ni tamaños sueltos fuera de los tokens |

### 1.2 Requisitos de dominio que tocan la interfaz (pág. 7)

- **Desanotar es permanente y «la interfaz gráfica lo deberá advertir apropiadamente».** Lleva un diálogo de confirmación que diga qué se pierde. La opción segura tiene el foco inicial y el botón destructivo dice lo que hace («Dar de baja mi colaboración», no «Aceptar»). Esto coincide con la decisión de la review: sin «Deshacer».
- **Postular solo con búsqueda abierta.** Con la búsqueda cerrada, el botón se reemplaza por el estado en palabras («Búsqueda cerrada») y se explica por qué.
- **Los datos de contacto se comparten recién al aceptar.** La pantalla lo dice antes de postular, para que la persona sepa qué se comparte y cuándo.
- **El cupo no se supera.** Con el cupo lleno, «Aceptar» se ve deshabilitado (con `aria-disabled`, sigue en el orden de Tab) y el motivo es visible y se lee con el lector de pantalla (U5).
- **El contacto restringido «debe fallar»** si no hay acceso. Va al estado «sin permiso», con un camino de vuelta.

### 1.3 Lo que aporta la Clase 10 al diseño de componentes

- **Componentizar** para legibilidad, reutilización y parametrización (D2). Cada componente de la maqueta tiene que poder nombrarse como un componente de React con sus props.
- **Datos de arriba hacia abajo** y estado en el ancestro común (D15-16). Un contador no se actualiza a mano: sale del mismo dato que la lista (U6).
- **Un hook de pedido que devuelve `{ data, loading, error }`** (D31). Cada pantalla de la maqueta dibuja esos tres estados, más el vacío.
- **`useContext` para la sesión**, sin anidar demasiados Providers (D28-29).

### 1.4 Entregable escrito

El enunciado pide una **justificación del cumplimiento de los requerimientos no funcionales**. Conviene escribirla a medida que se diseña: cada decisión de esta iteración se anota con su porqué (sección 9). Así, al cierre, la justificación se arma con lo ya escrito.

---

## 2. Patrones conocidos: ecommerce como modelo mental

El enunciado pide patrones de ecommerce. DonaTrack agrega una regla: **se nombra el patrón antes de dibujar**. Nunca se compara un patrón inventado contra uno conocido. La identidad de Huerta va en la forma, no en reinventar la navegación.

| Pantalla de Código a Voluntad    | Patrón de ecommerce   | Qué implica                                                                                                                                                                  |
| -------------------------------- | --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Landing                          | Portada de tienda     | Buscador arriba, accesos por categoría o rol, destacados. Las cifras, solo si son reales y con su fecha                                                                      |
| Explorar proyectos               | Catálogo con filtros  | Filtros a la izquierda en escritorio y plegables en móvil («Filtrar (n)»). Orden visible. Contador «Mostrando 1 a 12 de 57 proyectos». Paginador. **Filtros en la URL** (U9) |
| Página del proyecto              | Ficha de producto     | Título, estado y avance arriba, perfiles como «variantes» con su cupo y un solo botón principal: «Postularme a este perfil»                                                  |
| Formulario de postulación        | Checkout corto        | Hasta 3 pasos («Paso 1 de 2»), resumen con «Cambiar» antes de enviar y qué se comparte y cuándo                                                                              |
| Mi actividad / Mis postulaciones | Mis pedidos           | Lista con estado en palabras y detalle de cada una                                                                                                                           |
| Mis colaboraciones con baja      | Pedido con «cancelar» | Acción destructiva aparte, con diálogo                                                                                                                                       |
| Bandeja de mensajes              | Centro de mensajes    | Sin leer en negrita y con punto, leído apagado. Contador en la cabecera                                                                                                      |
| Mis proyectos (colectivo)        | Panel de vendedor     | Lista de proyectos con estado y pendientes, y botón «Nuevo proyecto»                                                                                                         |
| Alta y edición de proyecto       | Publicar producto     | Formulario en pasos: datos, perfiles y cupo, revisión                                                                                                                        |
| Postulaciones recibidas          | Gestión de pedidos    | Filtro por estado, aceptar y rechazar en cada tarjeta, cupo siempre visible                                                                                                  |
| Búsqueda de colaboradoras        | Catálogo con filtros  | Mismo componente que Explorar, filtrado por habilidades                                                                                                                      |
| Login y registro                 | Cuenta de tienda      | Elección de rol antes del formulario, etiquetas visibles, errores junto al campo                                                                                             |

**Navegación** (patrones del material de UX):

- Escritorio: barra superior con marca, secciones del rol y menú de cuenta con el **nombre de la cuenta**, no el rol.
- Móvil: barra inferior con 3 a 5 destinos del rol. Si son más de 5, se muestran 4 y «Más».
- **Una ruta por sección** (decisión de la review, resuelve U1): las pestañas pasan a ser enlaces con `aria-current="page"`. En móvil van en una fila con scroll horizontal, nunca apiladas.
- Migas de pan en todo lo que esté a 2 niveles o más. El «atrás» del navegador tiene que funcionar siempre.

---

## 3. Catálogo de componentes

La review ya fijó la lista que pasa a React. Acá se le suma, de DonaTrack, el **patrón que sigue cada componente y sus reglas**. Para la iteración 2, la regla de uso es esta: **si el componente existe, se usa tal cual; si falta, primero se agrega al catálogo y después a la pantalla.**

| Componente                | Patrón                          | Reglas                                                                                                                                                                                                                   |
| ------------------------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Button                    | Material Buttons                | Una acción principal por pantalla. Variantes: principal, secundario, sutil, peligro. El texto dice qué pasa («Aceptar a Juan Pérez»). `<button>` real. **Estilo distinto al de StatusPill** (U3)                         |
| Field / Select / Checkbox | Material Text fields            | Etiqueta visible arriba y ayuda debajo. El error va junto al campo, enlazado con `aria-describedby`, más un resumen arriba si hay varios. El placeholder no reemplaza la etiqueta y tiene su propio token de color (U10) |
| StatusPill                | Material Chips / badges         | El estado va siempre en palabras y el color acompaña. **No parece un botón**: sin sombra, sin cursor, sin hover                                                                                                          |
| CupoChip                  | Chip                            | «2 de 3 lugares ocupados»: el número en texto                                                                                                                                                                            |
| Progress                  | Material Progress (determinado) | **Dos componentes con rótulo**: `AvanceProyecto` (logros) y `CupoPerfil` (lugares). Nunca una barra sin rótulo (U3). El porcentaje, en texto                                                                             |
| ProjectCard               | Material Cards                  | Un tema por tarjeta y el título como enlace principal. Sin botón que compita con el enlace                                                                                                                               |
| SectionNav                | Material Navigation / Tabs      | Enlaces reales con `aria-current`. Hasta 6 en fila y con scroll horizontal en móvil                                                                                                                                      |
| Disclosure                | Expansion panel                 | `<details>` nativo. Para filtros en móvil y para «Ver más»                                                                                                                                                               |
| ConfirmDialog             | Material Dialogs                | `<dialog>` con `showModal()`. Fondo inerte. **Esc cierra, tocar afuera no**. Foco inicial en la opción segura y, al cerrar, vuelve al botón que lo abrió. Si falla el envío, el error va dentro del diálogo              |
| Toast                     | Material Snackbar               | **Solo para confirmar algo que ya pasó.** `aria-live="polite"`, **no roba el foco**, dura 6 s y se pausa con el puntero o el foco encima. Botón de cerrar y Esc. Sin «Deshacer» (U2)                                     |
| Banner                    | Material Banners                | Errores que afectan a toda la pantalla (red, 500): qué pasó, qué hacer y «Reintentar»                                                                                                                                    |
| EmptyState                | Material Empty states           | Título, qué significa y la acción posible: «Todavía no te postulaste a ningún proyecto. Explorar proyectos»                                                                                                              |
| LoadingState / Skeleton   | Material Progress               | Aparece si la espera pasa de 300 ms. `aria-busy` en la región. El brillo dura menos de 5 s y se apaga con «reducir movimiento»                                                                                           |
| Pagination                | Data tables                     | `« ‹ 1 2 3 … 9 › »` en escritorio y `‹ 3 de 9 ›` en móvil. Máximo 7 casillas, la actual con `aria-current`. Conserva filtros y búsqueda. Al cambiar de página, el foco va al título de la lista                          |
| Breadcrumbs               | Migas de pan                    | `<nav aria-label="Migas de pan">`. El último ítem no es enlace                                                                                                                                                           |
| PostulanteCard            | Card + acciones                 | Anónima hasta aceptar: habilidades y presentación, sin nombre ni contacto (decisión de la review)                                                                                                                        |
| MessageItem               | List item                       | Sin leer: fondo suave, punto y negrita. Leído: normal                                                                                                                                                                    |
| LogroList                 | Checklist                       | Progreso en texto. Alta con validación visible                                                                                                                                                                           |
| Stepper _(nuevo)_         | Material Steppers               | Para registro, postulación y alta de proyecto. Máximo 3 pasos, con «Paso N de M», Atrás/Siguiente y resumen final                                                                                                        |
| AccountMenu _(nuevo)_     | Menu                            | Con sesión, la cuenta se ve siempre, también en la landing y en las páginas de error                                                                                                                                     |
| ErrorPage _(nuevo)_       | —                               | 403, 404 y sesión vencida (401): qué pasó y un camino de vuelta. La 401 lleva al login y vuelve a la página de origen                                                                                                    |

**Qué ventana usar** (regla de DonaTrack):

- Un **diálogo que bloquea el fondo**, solo para lo irreversible o para un formulario muy corto.
- Un **desplegable liviano**, para menús, filtros y ayudas.
- Una **página aparte**, para procesos largos.

---

## 4. Estados: toda pantalla los dibuja

Es la regla de DonaTrack que más trabajo ahorra al pasar a React, porque coincide con el `{ data, loading, error }` de la Clase 10. **Cada pantalla de la maqueta se puede ver en cada estado** con un parámetro: `?estado=vacio|cargando|error|sin-permiso`. Explorar ya lo hace con `?cargando=1`.

| Estado                      | Cuándo                                             | Qué se ve                                                                       |
| --------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------- |
| Con datos                   | Caso normal                                        | El contenido                                                                    |
| Vacío                       | No hay datos                                       | Qué significa y qué se puede hacer                                              |
| Cargando                    | Espera de más de 300 ms                            | Esqueleto en listas e indicador con texto en acciones («Enviando postulación…») |
| Éxito                       | La acción salió bien                               | Toast que dice qué pasó                                                         |
| Error de validación         | Un campo tiene algo mal                            | El error junto al campo, en palabras simples y con cómo arreglarlo              |
| Error de red o del servidor | Falló la API                                       | Banner con «Reintentar». Lo escrito no se pierde                                |
| Sesión vencida (401)        | El JWT dura una hora (B9)                          | Aviso y login, y después vuelve a donde estaba                                  |
| Sin permiso (403)           | El rol no puede ver esto                           | Mensaje claro y camino de vuelta                                                |
| No existe (404)             | Proyecto borrado o id inválido                     | Mensaje y enlace a Explorar                                                     |
| Deshabilitado               | Falta una condición (cupo lleno, búsqueda cerrada) | Se ve inactivo y se dice por qué                                                |

Reglas que acompañan la tabla:

- **Qué aviso usar.** Si salió bien, toast. Si falló un campo, el error va junto al campo. Si falló algo que afecta a toda la pantalla, banner. Si es irreversible, diálogo antes de hacerlo.
- **Corte de conexión al enviar.** Se dice «No sabemos si se guardó» y cómo comprobarlo. Nunca se afirma que se guardó ni que no.
- **Un código de error de la API** (el código estable de B4) se muestra con su frase. Uno desconocido, con la frase de error inesperado, nunca con el código crudo.
- **Más allá de la última página** se muestra la última, nunca una lista vacía.

---

## 5. Textos y voz

### 5.1 Voz neutra (decisión de la review)

El dominio dice «colaboradora». La interfaz se reformula a neutro o usa el género de cada persona según sus pronombres.

| Hoy                                       | Propuesta                                                   |
| ----------------------------------------- | ----------------------------------------------------------- |
| «Soy colaboradora»                        | «Quiero colaborar»                                          |
| «Crear cuenta de colaboradora»            | «Crear mi cuenta para colaborar»                            |
| «312 colaboradoras»                       | «312 personas colaborando», si el dato es real              |
| «Desarrolladoras voluntarias se postulan» | «Personas que programan se postulan como voluntarias»       |
| «colaboradoras que saben hacerlo»         | «gente que sabe hacerlo»                                    |
| Saludo con el rol                         | Saludo con el nombre de la cuenta; el rol, como dato debajo |

Las formas neutras que ya existen («personas», «postulantes», «equipo») se mantienen. Cuando se habla de una persona concreta se usan los pronombres de su perfil.

### 5.2 Reglas de microcopy (de DonaTrack, adaptadas)

1. **El botón dice qué pasa al tocarlo**: «Postularme a Frontend», «Rechazar postulación», no «Enviar» ni «Aceptar».
2. La misma acción se llama igual en todo el flujo.
3. Los errores dicen qué pasó y cómo seguir, sin culpar y sin signos de exclamación.
4. Sin jerga técnica: nada de «409», «payload» ni ids.
5. Los estados vacíos invitan a hacer algo.
6. Fechas y cantidades en formato argentino: «18 de noviembre de 2026», «1.234».
7. Si se pide un dato sensible, se dice para qué se usa.
8. **Lo pendiente se dice pendiente** y cada estado dice lo que pasó, no lo que se espera que pase.
9. **No se promete lo que no existe** (U11). Fuera quedan «te avisamos antes que a nadie», «se les avisa», «queda en el historial» (no hay pantalla de historial) y «Mis proyectos» sin pantalla propia.
10. **Las cifras llevan período y fuente**, y una lista paginada dice qué tramo se ve, con el sustantivo: «Mostrando 1 a 12 de 57 proyectos».
11. Voseo, oraciones cortas y una idea por oración. Mayúscula solo al principio.

### 5.3 Filtro de tono: las 7 preguntas

Se adaptaron las de DonaTrack. Cada texto nuevo tiene que pasarlas:

1. ¿Se entiende qué hace Código a Voluntad y para quién es?
2. ¿Ayuda a resolver una necesidad real de un colectivo o de quien colabora?
3. ¿Es claro y honesto sobre el estado, el alcance y los resultados?
4. ¿Respeta la dignidad y la capacidad de acción de las personas y de los colectivos?
5. ¿Invita a participar sin culpa, miedo ni manipulación?
6. ¿Equilibra cercanía y profesionalismo?
7. ¿Cada afirmación concreta se puede respaldar con un dato?

La metáfora de la huerta va en títulos y rótulos. **Estados, cifras, acciones y errores no se adornan.**

---

## 6. Lenguaje visual y oficio

### 6.1 El piso, que no se negocia

- Contraste AA en texto y en controles, en claro y en oscuro. Hoy pasa, salvo el placeholder en oscuro (U10).
- Controles de 44×44 px o más, con 48 como objetivo.
- Nada desbordado entre 320 y 1920 px, también con el texto al 200 % (hoy desborda a 320 px).
- Se respeta `prefers-reduced-motion`.
- **El color nunca es la única señal.** Aplica a los estados, a los pines del mapa (U7) y a «Aceptar» frente a «Pendiente» (U4).
- Foco visible de 3 px. Ya está en verde y se conserva.

### 6.2 Criterios del material de UX

- **Largo de línea de 50 a 75 caracteres** en texto corrido (`max-width: 65ch` aprox.).
- Texto alineado a la izquierda, nunca justificado.
- Jerarquía por tamaño, peso y color, no por mayúsculas.
- **60-30-10**: 60 % neutro (crema y superficies), 30 % complementario (verde) y 10 % acento (miel o mostaza). Al cerrar cada pantalla, se revisa que el acento no se use de más.
- Los colores de respuesta (éxito, advertencia, error) son un sistema aparte de los colores de marca. **«Aceptar» lleva un token propio de acción positiva**, distinto de `--color-advertencia` (U4).

### 6.3 Autocrítica antes de mostrar una pantalla (DonaTrack)

1. ¿Qué se ve primero, qué después y qué al final? ¿Ese orden sirve a la tarea?
2. ¿A 360×640 se ve la acción principal sin scroll? (U8: hoy la cabecera ocupa de 204 a 252 px y hay 530 px de filtros antes del primer resultado.)
3. ¿Algo está solo de adorno? Se saca.
4. ¿Hay **una** audacia en la pantalla? Ni cero ni tres.
5. ¿Algún texto promete de más o deja leer como cumplido algo pendiente?

### 6.4 Lo que se evita

Degradados de adorno, grillas de tarjetas idénticas con la misma sombra, hover en todas las tarjetas, emojis en lugar de íconos, número gigante con etiqueta chica como recurso por defecto y animaciones de entrada en cada sección. **El movimiento solo explica un cambio.**

---

## 7. Arquitectura de la información

Los 8 principios de Dan Brown se aplican así:

| Principio              | Aplicación                                                                                         |
| ---------------------- | -------------------------------------------------------------------------------------------------- |
| Objetos                | Proyecto, perfil, postulación, colaboración y mensaje, cada uno con su página y sus estados        |
| Elecciones             | Pocas opciones a la vez: filtros plegables en móvil y un botón principal por pantalla              |
| Divulgación progresiva | La ficha del proyecto muestra primero estado, avance y perfiles. Logros e historia, a pedido       |
| Ejemplos               | Las tarjetas muestran habilidades y cupo, no solo el título                                        |
| Puertas delanteras     | Se entra a un proyecto por URL directa (desde un mensaje, por ejemplo) y la página dice dónde está |
| Clasificación múltiple | Proyectos por provincia, habilidad, estado y colectivo                                             |
| Navegación enfocada    | El menú principal lleva solo los destinos del rol                                                  |
| Crecimiento            | La estructura deja lugar a los extras: mapa, cifras, varios usuarios por colectivo                 |

**Mapa del sitio.** Se actualiza [`mapa-sitio-entrega-3.jpg`](mapa-sitio-entrega-3.jpg) con las pantallas nuevas y una tabla de **clics por tarea**:

| Tarea                              | Desde                         | Clics máximos       |
| ---------------------------------- | ----------------------------- | ------------------- |
| Postularse a un perfil             | Landing                       | 3                   |
| Aceptar o rechazar una postulación | Inicio del colectivo          | 2                   |
| Dar de baja una colaboración       | Inicio de quien colabora      | 3                   |
| Ver los mensajes                   | Cualquier pantalla con sesión | 1                   |
| Crear un proyecto                  | Inicio del colectivo          | 1 más el formulario |
| Buscar colaboradoras por habilidad | Inicio del colectivo          | 2                   |

Esta tabla es evidencia directa para el lineamiento «pocos clics» de la justificación.

---

## 8. Cómo se trabaja cada pantalla

Se adapta el proceso de 6 pasos de DonaTrack a lo que hace falta en esta iteración.

### 8.1 Ficha corta por flujo

Antes de dibujar, cada flujo nuevo tiene una ficha breve en `docs/ux/flujos/<flujo>.md` con estas secciones:

1. **Para quién y para qué**: rol, situación, dispositivo y qué quiere lograr.
2. **Patrón** de ecommerce o de Material que sigue.
3. **Endpoints** que usa, o el hueco de backend si falta.
4. **Recorrido** (wireflow): camino feliz y desvíos (cancelar, error, sin permiso, sesión vencida).
5. **Esquema** de cada pantalla.
6. **Estados**: tabla de la sección 4 con el texto de cada uno.
7. **Textos**: botones, errores y vacíos, que pasen el filtro de tono.
8. **Accesibilidad**: orden del foco, avisos `aria-live` y alternativa al mapa.
9. **Heurísticas**: una línea por cada una de las 10 de Nielsen y qué conviene probar con usuarios.

Las fichas no son burocracia. Son lo que Tomás y Bruno van a leer para construir su parte en React y el insumo directo de la justificación escrita.

### 8.2 Cuándo una pantalla está lista

- [ ] Usa solo tokens y componentes del catálogo.
- [ ] Se ve en todos sus estados (`?estado=…`) con el texto de la ficha.
- [ ] Ningún texto promete algo que la API no hace.
- [ ] Pasa el chequeo automático a 320, 375, 768, 1280 y 1920 px, en claro y en oscuro: axe sin problemas serios, nada desbordado, controles de 44 px o más y contraste AA.
- [ ] Se puede usar entera con teclado y el foco nunca se pierde.
- [ ] La acción principal se ve sin scroll a 360×640.
- [ ] Se pasó por WAVE, que es la herramienta que cita la cátedra.

### 8.3 Revisión

Al cerrar un lote de pantallas, una revisión con ojos frescos: otra persona del grupo o el revisor `ux-ui-reviewer` en un contexto nuevo. Sigue los vectores de DonaTrack:

- usabilidad (heurísticas);
- accesibilidad;
- anchos y toque;
- identidad (solo tokens);
- textos y tono;
- estados;
- requerimientos del enunciado;
- catálogo.

Severidades: **bloqueante**, que se arregla antes de seguir, y **sugerencia**. Tope de 3 vueltas por pantalla: después decide el grupo.

### 8.4 A/B, solo cuando hay dos buenas respuestas

Si una pantalla admite dos disposiciones razonables (por ejemplo, filtros laterales o en una hoja desde abajo en móvil), se arman dos variantes que difieren **solo** en eso y elige el grupo. Se presentan con una captura y 2 o 3 líneas por variante, y la elección se anota con su porqué. No se usa para decidir lo que ya fija un estándar.

---

## 9. Plan de la iteración 2

### 9.1 Limpieza de la base (antes de las pantallas nuevas)

Es la deuda que señaló la review. Conviene hacerla primero porque es la base que pasa a React.

1. **Un solo juego de tokens oscuros.** Hoy está duplicado en `estilos.css:88-118` y `119-147`. Se deja un bloque y se aplica a los dos selectores.
2. **Tokens que faltan:**
   - `--color-accion-positiva` (U4) y `--color-placeholder` (U10);
   - los breakpoints como `--medida-quiebre-*`, documentados;
   - la escala tipográfica completa (hoy hay 1.3rem, 1.15rem y otros sueltos);
   - el color del botón de peligro y del fondo del diálogo.
3. **Los 27 estilos inline**, afuera:
   - las barras pasan a `--avance: 40%` por custom property;
   - el sprite SVG, a una clase;
   - los márgenes, a utilidades de espaciado.
4. **Selectores acoplados al contexto.** `.tarjeta-pie .btn` y `.filtros .ayuda { display: none }` pasan a variantes del componente.
5. **Clases definidas y sin uso, y usadas y sin definir.** Se borran las primeras (`.azulejo`, `.etiqueta`, `.tarjeta-acciones`, `.seccion--alt`) y se define `.icono-inline`.
6. **Fuentes autoalojadas** (Bricolage Grotesque y Figtree son OFL).
7. **Página de catálogo** (`catalogo.html`) con cada componente en todas sus variantes y estados. Es la referencia que Nico tiene que publicar antes de que Tomás y Bruno arranquen, y después se traduce a Storybook o a una ruta `/catalogo` en React.

### 9.2 Hallazgos U1 a U11

| #   | Arreglo                                                                                                           | Componente afectado  |
| --- | ----------------------------------------------------------------------------------------------------------------- | -------------------- |
| U1  | Pestañas como rutas y fila con scroll horizontal en móvil                                                         | SectionNav           |
| U2  | Fuera el «Deshacer». ConfirmDialog antes y Toast simple después, sin robar el foco, con Esc y botón de cerrar     | ConfirmDialog, Toast |
| U3  | StatusPill sin aspecto de botón. Dos barras con rótulo                                                            | StatusPill, Progress |
| U4  | Token de acción positiva para «Aceptar»                                                                           | Button               |
| U5  | `aria-disabled` con el motivo visible y enlazado                                                                  | Button               |
| U6  | Contadores derivados del mismo dato que la lista                                                                  | (comportamiento)     |
| U7  | Lista equivalente al mapa, pines diferenciados por forma además de color, operables con teclado. Leaflet en React | Mapa + lista         |
| U8  | Cabecera compacta en móvil y filtros en un Disclosure «Filtrar (n)»                                               | Header, Disclosure   |
| U9  | Sin «Aplicar»: los filtros escriben la query string                                                               | Filtros              |
| U10 | Placeholder por token                                                                                             | Field                |
| U11 | Revisión de textos con el filtro de tono y voz neutra                                                             | Todos                |

### 9.3 Pantallas nuevas, por orden de prioridad

Va primero lo obligatorio que define componentes que se reutilizan.

| Orden | Pantalla                                                                    | Caso de uso | Quién la construye después en React | Componentes nuevos que estrena |
| ----- | --------------------------------------------------------------------------- | ----------- | ----------------------------------- | ------------------------------ |
| 1     | Login y registro por rol                                                    | Login, a, b | Tomás                               | Stepper, AccountMenu           |
| 2     | Página de proyecto completa: perfiles, ocupantes, avance, repo y producción | e           | Nico                                | —                              |
| 3     | Formulario de postulación                                                   | h           | Nico                                | Stepper                        |
| 4     | Mis proyectos, alta y edición, perfiles y cupo                              | c           | Bruno                               | Stepper                        |
| 5     | Postulaciones recibidas (anónimas)                                          | h           | Tomás                               | PostulanteCard                 |
| 6     | Mis colaboraciones y Equipo con baja de ambos lados                         | i           | Tomás                               | ConfirmDialog de baja          |
| 7     | Búsqueda de colaboradoras, perfil público y envío de mensaje                | d, f        | Bruno                               | —                              |
| 8     | Bandeja completa y contacto restringido                                     | g, j        | Nico / Tomás                        | —                              |
| 9     | Edición de organización y de colaboradora                                   | a, b        | Tomás                               | —                              |
| 10    | Páginas de error: 401, 403, 404, red                                        | —           | Nico                                | ErrorPage                      |

Extras, solo después de lo obligatorio: mensajes enviados del colectivo, usuarios del colectivo y landing con cifras reales.

### 9.4 Registro de decisiones

Cada decisión de esta iteración se anota en `docs/ux/decisiones.md` con este formato:

> **Decisión** · **Alternativas** · **Por qué** (heurística, lineamiento del enunciado o principio que aplica) · **Costo**

Al cierre, la justificación de los requerimientos no funcionales se arma agrupando estas entradas por lineamiento del enunciado (sección 1.1).

---

## 10. Qué queda sin cubrir

- **Test con usuarios.** La revisión heurística no lo reemplaza. Con una tarea por rol y 3 a 5 personas alcanza para detectar lo grueso. Sirve como argumento en la justificación, aunque la cátedra no lo pida.
- **Lector de pantalla real, Safari y Firefox.** Las revisiones anteriores no los cubrieron.
- **Lo que no aplica de DonaTrack.** «Funciona sin JavaScript» y «mejora progresiva con HTMX» no se trasladan: E3 es una SPA en React por enunciado. Lo que sí se mantiene es el espíritu: si algo falla, la pantalla nunca queda vacía ni colgada.
- **Contradicción en DonaTrack sobre el largo de línea** («80 o menos» en un documento, «50 a 75» en otro). Se adopta 50 a 75, que es lo del material de UX.
