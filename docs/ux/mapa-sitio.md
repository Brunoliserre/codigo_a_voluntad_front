# Mapa del sitio

Código a Voluntad · grupo 7 · 14/11/2026 · versión 1.0 · ítem N-011 del [backlog](../backlog-nico.md)

> **Nota.** Este mapa reemplaza a [`mapa-sitio-entrega-3.jpg`](mapa-sitio-entrega-3.jpg). La imagen queda en el repositorio como la versión de la Entrega 3. Desde ahora vale este documento.

## Para qué sirve

- Fija las rutas del front en español (D30) y el inicio de cada rol (D28). De acá sale el mapa de rutas de N-107.
- Es la evidencia del lineamiento «pocos clics». La tabla de clics por tarea se cuenta sobre el diagrama (sección 7 de los [lineamientos](lineamientos-maqueta-iteracion-2.md#7-arquitectura-de-la-información)).

Fuentes: las decisiones D1 a D30 del [backlog](../backlog-nico.md#2-decisiones-de-la-ronda-del-1411) y las decisiones 22 a 25 de las [decisiones de la maqueta](decisiones-maqueta.md). Si una ruta no está fijada en ningún documento, se la propone en español y se la marca como **propuesta**.

## Qué cambió respecto de la Entrega 3

- Las rutas están en español, en minúscula y sin tildes (D30).
- Cada rol entra por la sección que tiene pendientes: Mis postulaciones o Mis proyectos (D28).
- Con sesión hay una barra inferior en el celular, con los destinos del rol, Mensajes y Cuenta (decisión 22). En escritorio, los mismos destinos van arriba.
- Mensajes dejó de ser una pestaña de Mi actividad. Es un destino propio de la barra, de la persona colaboradora, con su bandeja (lo que el backend ya ofrece). El colectivo no recibe mensajes, así que no lo tiene hasta que entre el extra P2 de mensajes enviados (ver «Mensajes según el rol»).
- La página de proyecto es una sola ruta, con secciones por ancla o por pestaña con hash (decisión 23).
- Postularse es una pantalla de confirmación, sin pasos (D8).
- Ingresar y registrarse son pantallas propias. El registro pide elegir el rol y sigue con un Stepper (D20).
- Aparecen las páginas de error y la de sesión vencida (D9, N-208).
- `/catalogo` existe solo en desarrollo (D19).
- Explorar y la página de proyecto ya no son una rama aparte («Explorar sin cuenta»). Son públicas y se ven igual con sesión.
- Buscar colaboradoras y el perfil público pasan a ser del colectivo con sesión. En la Entrega 3 colgaban también de la rama pública. Es una **propuesta**.

## Cómo leer el diagrama

- **Rectángulo:** una pantalla, con su ruta en código.
- **Rectángulo de borde doble:** un diálogo de confirmación.
- **Rectángulo redondeado:** un aviso o un resultado. Después de un aviso, la persona sigue en la pantalla donde estaba.
- **Hexágono:** un grupo de pantallas con la misma navegación. Una flecha que sale de un hexágono sale de cada pantalla del grupo (tabla de grupos, más abajo).
- **Flecha continua:** un clic. El texto es el control que se toca.
- **Flecha punteada:** cero clics. Pasa sola: una redirección o una página de error.
- **Colores:** azul, público. Verde, persona colaboradora. Naranja, colectivo. Violeta, compartido con sesión. Gris, errores. Amarillo, navegación. El color acompaña: el título de cada recuadro dice lo mismo.

En el diagrama, «Título del proyecto» de Mis proyectos lleva a Postulaciones recibidas; con el campo `pendientes` (decisión 32; el backend lo trae solo para el colectivo dueño), la tarjeta suma «N pendientes» con el mismo destino. «Eliminar el proyecto» no está: no hay `DELETE /proyectos/:id` y queda fuera de alcance hasta que exista el endpoint ([ficha de logros](flujos/bruno-logros.md#3-endpoints)).

No se dibujan las flechas de «Atrás» entre los pasos del registro (cada paso va en `?paso=N`) ni los filtros, que viajan en la query string (U9). Tampoco se dibujan los extras de varios usuarios por colectivo y mapa. Si entran, se agregan acá con su ruta. Los mensajes enviados del colectivo tampoco se dibujan: son un extra P2 y, si entran, se agregan acá.

## Diagrama

```mermaid
flowchart TB
  classDef pub fill:#dbe8ff,stroke:#1f5fbf,color:#0f1d33
  classDef col fill:#d8f0d8,stroke:#2f7a35,color:#10240f
  classDef org fill:#ffe3cc,stroke:#c2570c,color:#33190a
  classDef com fill:#ece3f7,stroke:#6b3fa0,color:#201230
  classDef err fill:#eeeeee,stroke:#666666,color:#1a1a1a
  classDef nav fill:#fff6c9,stroke:#8a6d00,color:#2b2400,stroke-dasharray:4 3
  classDef dev fill:#ffffff,stroke:#666666,color:#1a1a1a,stroke-dasharray:2 2
  subgraph G_PUB["Público (también se ve con sesión)"]
    PORTADA["Portada<br/>/"]
    EXPLORAR["Explorar proyectos<br/>/proyectos"]
    PROYECTO["Página de proyecto<br/>/proyectos/:id<br/>secciones: #perfiles · #equipo · #avance"]
    LOGIN["Ingresar<br/>/ingresar"]
    REGISTRO["Elegir rol<br/>/registro"]
    REG1["Registro (paso 1 de 3)<br/>/registro/:rol"]
    REG2["Registro (paso 2 de 3)"]
    REG3["Registro (paso 3 de 3)<br/>resumen"]
  end
  subgraph G_COM["Con sesión"]
    MENS["Mensajes<br/>/mensajes<br/>bandeja de la colaboradora"]
    MENS_AB(["Mensaje abierto<br/>se expande en el lugar<br/>se marca leído"])
    MENU["Menú de cuenta<br/>Mi perfil o Mi organización · Salir"]
  end
  subgraph G_COL["Persona colaboradora"]
    MA_POST["Mis postulaciones<br/>/mi-actividad/postulaciones<br/>inicio de la persona colaboradora"]
    MA_COLAB["Mis colaboraciones<br/>/mi-actividad/colaboraciones"]
    CONF["Confirmación de postulación<br/>/proyectos/:id/postular/:perfilId"]
    DLG_RETIRO[["Diálogo: retirar postulación"]]
    OK_RETIRO(["Aviso: postulación retirada"])
    DLG_BAJA[["Diálogo: dar de baja mi colaboración"]]
    OK_BAJA(["Aviso: colaboración dada de baja"])
    PERFIL_C["Mi perfil<br/>/perfil<br/>consultar y editar"]
  end
  subgraph G_ORG["Colectivo"]
    MISPROY["Mis proyectos<br/>/mis-proyectos<br/>inicio del colectivo"]
    ALTA1["Nuevo proyecto (paso 1 de 3)<br/>/mis-proyectos/nuevo"]
    ALTA2["Nuevo proyecto (paso 2 de 3)"]
    ALTA3["Nuevo proyecto (paso 3 de 3)<br/>convocatoria y revisión"]
    GP_POST["Postulaciones recibidas<br/>/mis-proyectos/:id/postulaciones"]
    GP_PERF["Perfiles y búsquedas<br/>/mis-proyectos/:id/perfiles"]
    GP_EQUIPO["Equipo y contactos<br/>/mis-proyectos/:id/equipo"]
    GP_AVANCE["Avance y logros<br/>/mis-proyectos/:id/avance"]
    EDITAR["Editar proyecto<br/>/mis-proyectos/:id/editar<br/>una sola pantalla"]
    OK_ACEPTAR(["Aviso: postulación aceptada"])
    DLG_RECHAZAR[["Diálogo: rechazar postulación"]]
    OK_RECHAZAR(["Aviso: postulación rechazada"])
    DLG_DESAS[["Diálogo: desasociar del proyecto"]]
    OK_DESAS(["Aviso: persona desasociada"])
    DLG_CIERRE[["Diálogo: finalizar el proyecto"]]
    COLABS["Buscar colaboradoras<br/>/colaboradoras"]
    CHIP["Chip Habilidades abierto"]
    COLABS_FILT["Colaboradoras filtradas<br/>/colaboradoras?habilidad=…"]
    PERFIL_PUB["Perfil público de colaboradora<br/>/colaboradoras/:id"]
    MSG["Enviar mensaje<br/>/colaboradoras/:id/mensaje"]
    OK_MSG(["Aviso: mensaje enviado"])
    ORG["Mi organización<br/>/organizacion<br/>consultar y editar"]
  end
  subgraph G_ADM["Administración"]
    ADMIN["Administración<br/>/admin"]
  end
  subgraph G_ERR["Errores y sesión vencida"]
    E404["No existe (404)<br/>*"]
    E403["Sin permiso (403)<br/>reemplaza a la pantalla, sin cambiar la URL"]
    ERED["Error de red o del servidor<br/>banner con Reintentar"]
    SV["Sesión vencida<br/>/sesion-vencida"]
    ORIGEN["La pantalla donde estabas<br/>la ruta de origen"]
  end
  subgraph G_NAV["Navegación siempre a la vista"]
    NAV_PUB{{"Navegación sin sesión<br/>barra inferior: Explorar · Ingresar · Crear cuenta"}}
    NAV_C{{"Navegación de persona colaboradora<br/>barra inferior: Explorar · Mi actividad · Mensajes · Cuenta"}}
    NAV_O{{"Navegación de colectivo<br/>barra inferior: Mis proyectos · Personas · Cuenta"}}
    SECC_G{{"Secciones de un proyecto<br/>SectionNav de la gestión"}}
  end
  subgraph G_DEV["Solo en desarrollo"]
    CATALOGO["Catálogo de componentes<br/>/catalogo<br/>solo en desarrollo"]
  end
  %% Navegación sin sesión
  NAV_PUB -->|"Marca Código a Voluntad"| PORTADA
  NAV_PUB -->|"Explorar proyectos"| EXPLORAR
  NAV_PUB -->|"Ingresar"| LOGIN
  NAV_PUB -->|"Crear cuenta"| REGISTRO
  %% Portada, Explorar y Página de proyecto
  PORTADA -->|"Tarjeta de un proyecto destacado"| PROYECTO
  PORTADA -->|"Ver todos los proyectos o buscar"| EXPLORAR
  PORTADA -->|"Sumarme para colaborar o Sumar mi colectivo"| REG1
  EXPLORAR -->|"Título de la tarjeta"| PROYECTO
  PROYECTO -->|"Postularme a ‹perfil› (con sesión de colaboradora)"| CONF
  PROYECTO -->|"Postularme a ‹perfil› (sin sesión)"| LOGIN
  %% Ingreso y registro
  REGISTRO -->|"Elegir rol"| REG1
  REG1 -->|"Siguiente"| REG2
  REG2 -->|"Siguiente"| REG3
  REG3 -->|"Crear mi cuenta (colaboradora)"| MA_POST
  REG3 -->|"Crear mi cuenta (colectivo)"| MISPROY
  LOGIN -->|"Ingresar (colaboradora)"| MA_POST
  LOGIN -->|"Ingresar (colectivo)"| MISPROY
  LOGIN -->|"Ingresar (administración)"| ADMIN
  LOGIN -->|"Ingresar (venía de postularse)"| CONF
  LOGIN -->|"Ingresar (venía de una ruta privada o de una sesión vencida)"| ORIGEN
  %% Navegación con sesión
  NAV_C -->|"Explorar"| EXPLORAR
  NAV_C -->|"Mi actividad"| MA_POST
  NAV_C -->|"Mensajes (con contador)"| MENS
  NAV_C -->|"Cuenta"| MENU
  NAV_O -->|"Mis proyectos"| MISPROY
  NAV_O -->|"Personas"| COLABS
  NAV_O -->|"Cuenta"| MENU
  MENU -->|"Mi perfil (colaboradora)"| PERFIL_C
  MENU -->|"Mi organización (colectivo)"| ORG
  MENU -->|"Salir"| PORTADA
  MENS -->|"Abrir un mensaje"| MENS_AB
  MENS_AB -->|"Ver el proyecto"| PROYECTO
  CONF -->|"Postularme a ‹perfil›: aviso de postulación enviada"| MA_POST
  %% Mi actividad
  MA_POST -->|"Mis colaboraciones"| MA_COLAB
  MA_COLAB -->|"Mis postulaciones"| MA_POST
  MA_POST -->|"Título del proyecto"| PROYECTO
  MA_COLAB -->|"Título del proyecto"| PROYECTO
  MA_POST -->|"Retirar postulación"| DLG_RETIRO
  DLG_RETIRO -->|"Retirar mi postulación"| OK_RETIRO
  MA_COLAB -->|"Dar de baja"| DLG_BAJA
  DLG_BAJA -->|"Dar de baja mi colaboración"| OK_BAJA
  %% Mis proyectos
  MISPROY -->|"Nuevo proyecto"| ALTA1
  ALTA1 -->|"Siguiente"| ALTA2
  ALTA2 -->|"Siguiente"| ALTA3
  ALTA3 -->|"Publicar proyecto"| MISPROY
  MISPROY -->|"Título del proyecto"| GP_POST
  SECC_G -->|"Postulaciones"| GP_POST
  SECC_G -->|"Perfiles y búsquedas"| GP_PERF
  SECC_G -->|"Equipo y contactos"| GP_EQUIPO
  SECC_G -->|"Avance y logros"| GP_AVANCE
  SECC_G -->|"Editar proyecto"| EDITAR
  SECC_G -->|"Ver página pública"| PROYECTO
  EDITAR -->|"Guardar cambios (vuelve a la sección de donde vino)"| SECC_G
  EDITAR -->|"Perfiles y búsquedas"| GP_PERF
  GP_POST -->|"Aceptar a ‹persona›"| OK_ACEPTAR
  GP_POST -->|"Rechazar"| DLG_RECHAZAR
  DLG_RECHAZAR -->|"Rechazar postulación"| OK_RECHAZAR
  GP_POST -->|"Nombre de la persona (si no es anónima)"| PERFIL_PUB
  GP_EQUIPO -->|"Nombre de la persona"| PERFIL_PUB
  GP_EQUIPO -->|"Desasociar"| DLG_DESAS
  DLG_DESAS -->|"Desasociar de este proyecto"| OK_DESAS
  SECC_G -->|"Finalizar proyecto (botón de la cabecera de la gestión)"| DLG_CIERRE
  %% Buscar colaboradoras y enviar un mensaje
  COLABS -->|"Chip Habilidades"| CHIP
  CHIP -->|"Elegir una habilidad"| COLABS_FILT
  COLABS -->|"Ver perfil"| PERFIL_PUB
  COLABS_FILT -->|"Ver perfil"| PERFIL_PUB
  COLABS -->|"Enviar mensaje (decisión 45)"| MSG
  COLABS_FILT -->|"Enviar mensaje (decisión 45)"| MSG
  PERFIL_PUB -->|"Enviar mensaje"| MSG
  MSG -->|"Enviar mensaje"| OK_MSG
  %% Errores y sesión vencida
  ORIGEN -.->|"ruta o id inexistente"| E404
  ORIGEN -.->|"el rol no puede ver esto"| E403
  ORIGEN -.->|"falla la red o el servidor"| ERED
  ORIGEN -.->|"la API responde 401"| SV
  ORIGEN -.->|"ruta privada sin sesión"| LOGIN
  E404 -->|"Explorar proyectos"| EXPLORAR
  E404 -->|"Ir al inicio"| PORTADA
  E403 -->|"Ir al inicio (colaboradora)"| MA_POST
  E403 -->|"Ir al inicio (colectivo)"| MISPROY
  ERED -->|"Reintentar"| ORIGEN
  SV -->|"Ingresar de nuevo"| LOGIN
  class PORTADA,EXPLORAR,PROYECTO,LOGIN,REGISTRO,REG1,REG2,REG3 pub
  class MENS,MENS_AB,MENU,ADMIN com
  class MA_POST,MA_COLAB,CONF,DLG_RETIRO,OK_RETIRO,DLG_BAJA,OK_BAJA,PERFIL_C col
  class MISPROY,ALTA1,ALTA2,ALTA3,GP_POST,GP_PERF,GP_EQUIPO,GP_AVANCE,EDITAR,OK_ACEPTAR,DLG_RECHAZAR,OK_RECHAZAR,DLG_DESAS,OK_DESAS,DLG_CIERRE,COLABS,CHIP,COLABS_FILT,PERFIL_PUB,MSG,OK_MSG,ORG org
  class E404,E403,ERED,SV,ORIGEN err
  class NAV_PUB,NAV_C,NAV_O,SECC_G nav
  class CATALOGO dev
```

### Reglas de navegación que usa el diagrama

1. **Sin sesión** (decisión 61 de la maqueta): Explorar proyectos, Ingresar y Crear cuenta, en la barra inferior en el celular y en la cabecera en escritorio, y la marca, que lleva a la Portada.
2. **Con sesión:** la barra está en todas las pantallas, también en la Portada. En el celular va abajo y en escritorio, arriba.
   - Persona colaboradora: Explorar, Mi actividad, Mensajes y Cuenta.
   - Colectivo: Mis proyectos, Personas y Cuenta. No lleva Mensajes hasta que exista el endpoint de enviados (extra P2).
   - Son 4 destinos como máximo, menos que el tope de 5 de los lineamientos.
   - El contador de no leídos es solo de la persona colaboradora y depende de X-11. El colectivo no recibe mensajes.
   - «Cuenta» abre el menú con Mi perfil o Mi organización, y Salir.
3. **Inicio de cada rol (D28):** «Mi actividad» lleva a Mis postulaciones y el inicio del colectivo es Mis proyectos. Después de ingresar o de crear la cuenta se llega ahí.
4. **Secciones:** Mi actividad tiene dos, con una ruta cada una (N-205). La gestión de un proyecto tiene cuatro, más Editar, con una ruta cada una.
5. **Página de proyecto:** una sola ruta. En escritorio, un índice de anclas. En el celular, pestañas con hash. La sección de entrada es Perfiles, así que postularse no pide un clic extra.
6. **Rutas privadas:** sin sesión llevan a Ingresar y, al ingresar, vuelven a la ruta de origen. Con el rol equivocado se ve «Sin permiso (403)». Sin acceso a un contacto restringido, falla solo el bloque de contacto de esa persona (no la pantalla): ver la ficha de contacto.
7. **Cupo lleno o búsqueda cerrada:** no hay flecha.
   - Con el cupo lleno, «Aceptar» se ve deshabilitado (con `aria-disabled`, sigue en el orden de Tab) y dice por qué.
   - Con la búsqueda cerrada, el botón «Postularme a ‹perfil›» no existe: lo reemplaza el estado en palabras («Búsqueda cerrada») con el motivo (N-203).
   - Con el cupo del perfil lleno, tampoco hay «Postularme a ‹perfil›»: el perfil muestra «Cupo completo» con el motivo (N-203).

### Grupos de pantallas

| Grupo                              | Pantallas que incluye                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Navegación sin sesión              | Portada, Explorar proyectos, Página de proyecto, Ingresar, Elegir rol, Registro (paso 1 de 3), Registro (paso 2 de 3), Registro (paso 3 de 3), Sesión vencida, No existe (404)                                                                                                                                                                                                                                                                                           |
| Navegación de persona colaboradora | Portada, Explorar proyectos, Página de proyecto, Confirmación de postulación, Mis postulaciones, Mis colaboraciones, Mensajes, Mensaje abierto, Mi perfil, Sin permiso (403), No existe (404), Error de red o del servidor                                                                                                                                                                                                                                               |
| Navegación de colectivo            | Portada, Explorar proyectos, Página de proyecto, Mis proyectos, Nuevo proyecto (paso 1 de 3), Nuevo proyecto (paso 2 de 3), Nuevo proyecto (paso 3 de 3), Postulaciones recibidas, Perfiles y búsquedas, Equipo y contactos, Avance y logros, Editar proyecto, Buscar colaboradoras, Chip Habilidades abierto, Colaboradoras filtradas, Perfil público de colaboradora, Enviar mensaje, Mi organización, Sin permiso (403), No existe (404), Error de red o del servidor |
| Secciones de un proyecto           | Postulaciones recibidas, Perfiles y búsquedas, Equipo y contactos, Avance y logros, Editar proyecto                                                                                                                                                                                                                                                                                                                                                                      |

## Rutas

Una ruta es **fijada** si la fija un documento, y **propuesta** si la propone este mapa. Las rutas privadas las conecta Tomás (X-09).

### Públicas

| Ruta              | Pantalla                | Estado                          | Nota                                                                                                                                                                                                                                                                          |
| ----------------- | ----------------------- | ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`               | Portada                 | Propuesta                       | Buscador, accesos por rol, proyectos destacados y cifras (N-201)                                                                                                                                                                                                              |
| `/proyectos`      | Explorar proyectos      | Propuesta                       | Sin `?vista`, la Lista en el celular y el Mapa desde 48em (decisión 74); el botón escribe `?vista=lista` o `?vista=mapa`. Filtros, orden y página en la query. Cada provincia lleva a `?provincia=<id>&vista=lista`; «Ver todos los proyectos» de la portada, a `?vista=mapa` |
| `/proyectos/:id`  | Página de proyecto      | **Fijada** (decisión 23, N-003) | Una sola ruta. Secciones por hash: `#perfiles` (la de entrada), `#equipo` y `#avance`. La decisión 23 nombra `#equipo`; los otros dos siguen el boceto                                                                                                                        |
| `/ingresar`       | Ingresar                | Propuesta                       | Un solo formulario para los dos roles: la cuenta ya sabe cuál es el suyo                                                                                                                                                                                                      |
| `/registro`       | Elegir rol              | Propuesta                       | Se elige «Sumarme para colaborar» o «Sumar mi colectivo», los textos de la portada (decisión 15, D20)                                                                                                                                                                         |
| `/registro/:rol`  | Registro con Stepper    | Propuesta                       | `:rol` vale `colaboradora` o `colectivo`. Hasta 3 pasos; cada paso va en la URL (`?paso=N`, decisión del 14/11)                                                                                                                                                               |
| `/sesion-vencida` | Sesión vencida          | Propuesta                       | D9, N-208: aviso, ingreso y regreso a la ruta de origen. Lo escrito se conserva en `sessionStorage`                                                                                                                                                                           |
| `*`               | No existe (404)         | Propuesta                       | N-208. Lleva a Explorar y a la Portada                                                                                                                                                                                                                                        |
| `/catalogo`       | Catálogo de componentes | **Fijada** (D19)                | Solo en desarrollo. Ningún enlace del sitio lleva ahí y en producción cae en la 404                                                                                                                                                                                           |

El 403 y el error de red no tienen ruta: reemplazan a la pantalla sin cambiar la URL. El 403 por rol lo resuelve RutaPrivada con ErrorPage `tipo="sin-permiso"` y «Ir al inicio» del rol. El 403 de un contacto restringido no va a la ErrorPage: falla solo el bloque de esa persona, en Equipo y contactos y en las tarjetas aceptadas de Postulaciones recibidas (decisión 53).

### Administración

| Ruta     | Pantalla       | Estado                  | Nota                                                                                                                                                                                                                                                                                                                                       |
| -------- | -------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/admin` | Administración | Propuesta (decisión 62) | Rol `ADMIN`. Inicio de la cuenta de administración después de ingresar. Panel con los colectivos y las personas colaboradoras registradas, y habilidades con listado, alta y cambio de nombre (N-404, decisión 91; no se borran). La sección va en `?seccion=colectivos`, `personas` o `habilidades` y la página del listado en `?pagina=` |

### Persona colaboradora

| Ruta                                | Pantalla                    | Estado    | Nota                                                                        |
| ----------------------------------- | --------------------------- | --------- | --------------------------------------------------------------------------- |
| `/mi-actividad`                     | (redirige)                  | Propuesta | Redirige a `/mi-actividad/postulaciones` (D28)                              |
| `/mi-actividad/postulaciones`       | Mis postulaciones           | Propuesta | Inicio del rol. Con retiro confirmado por diálogo (N-205)                   |
| `/mi-actividad/colaboraciones`      | Mis colaboraciones          | Propuesta | La construye Tomás (N-205). Con la baja confirmada por diálogo              |
| `/proyectos/:id/postular/:perfilId` | Confirmación de postulación | Propuesta | D8: una pantalla, sin pasos. Sin sesión pide ingresar y vuelve acá          |
| `/perfil`                           | Mi perfil                   | Propuesta | Datos, habilidades y contactos: se consulta y se edita en la misma pantalla |

### Colectivo

| Ruta                               | Pantalla                | Estado    | Nota                                                                                                                                                                                                                                                   |
| ---------------------------------- | ----------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/mis-proyectos`                   | Mis proyectos           | Propuesta | Inicio del rol (D28). Con el campo `pendientes` (decisión 32), cada proyecto muestra sus pendientes                                                                                                                                                    |
| `/mis-proyectos/nuevo`             | Nuevo proyecto          | Propuesta | Stepper de 3 pasos: datos, perfiles y cupo, convocatoria y revisión                                                                                                                                                                                    |
| `/mis-proyectos/:id`               | (redirige)              | Propuesta | Redirige a `/mis-proyectos/:id/postulaciones`: se llega a lo que tiene pendientes (D28)                                                                                                                                                                |
| `/mis-proyectos/:id/postulaciones` | Postulaciones recibidas | Propuesta | Nombre visible con enlace al perfil público o, sin nombre, «Postulación anónima N» o «Postulación N» (D6, decisión 27)                                                                                                                                 |
| `/mis-proyectos/:id/perfiles`      | Perfiles y búsquedas    | Propuesta | Perfiles, cupo y búsqueda abierta o cerrada                                                                                                                                                                                                            |
| `/mis-proyectos/:id/equipo`        | Equipo y contactos      | Propuesta | Sin acceso a un contacto, falla solo el bloque de esa persona; el resto del equipo se sigue viendo (decisión 53)                                                                                                                                       |
| `/mis-proyectos/:id/avance`        | Avance y logros         | Propuesta | Logros y avance del proyecto. «Finalizar proyecto» no es de esta sección: es un botón de la cabecera de la gestión, común a todas las secciones (decisión 50); no hay endpoint para eliminar. El texto de «finalizar» espera a que Tomás confirme X-07 |
| `/mis-proyectos/:id/editar`        | Editar proyecto         | Propuesta | Una sola pantalla con los datos del proyecto y un enlace a Perfiles y búsquedas; no repite los pasos del alta (decisión 51)                                                                                                                            |
| `/colaboradoras`                   | Buscar colaboradoras    | Propuesta | Mismo componente que Explorar: búsqueda (`?q=`), habilidades (`?habilidad=`, uno por código), si reciben mensajes (`?aceptaMensajes=true` o `false`, decisión 90) y página (`?pagina=`). Solo colectivo con sesión                                     |
| `/colaboradoras/:id`               | Perfil público          | Propuesta | Solo colectivo con sesión                                                                                                                                                                                                                              |
| `/colaboradoras/:id/mensaje`       | Enviar mensaje          | Propuesta | Podría ser un diálogo. Lo define la ficha para Bruno (N-115); el recorrido cuenta lo mismo                                                                                                                                                             |
| `/organizacion`                    | Mi organización         | Propuesta | Datos del colectivo: se consultan y se editan en la misma pantalla                                                                                                                                                                                     |

### Compartida con sesión

| Ruta        | Pantalla | Estado    | Nota                                                                                          |
| ----------- | -------- | --------- | --------------------------------------------------------------------------------------------- |
| `/mensajes` | Mensajes | Propuesta | Lista que se expande en el lugar (D29). Solo de la persona colaboradora por ahora (ver abajo) |

### Mensajes según el rol

| Rol                  | Qué ve en Mensajes                                                                                                                           | Qué ofrece hoy el backend                                                              | Prioridad                  |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | -------------------------- |
| Persona colaboradora | Su bandeja: lista que se expande, marca leído al abrir y contador en la barra (D29, N-206)                                                   | Listado de mensajes internos (bandeja de la colaboradora). El contador depende de X-11 | Bandeja P0. Contador extra |
| Colectivo            | Nada: no tiene Mensajes en la barra hasta que exista el endpoint de enviados (los mensajes que envió a colaboradoras, sin leído ni contador) | Nada: hace falta `GET /colectivos/:id/mensajes` (endpoint nuevo)                       | **Extra P2**               |

El colectivo no tiene Mensajes hasta que entre el extra de enviados: ni en la barra ni en el diagrama. Si entra, se agregan la flecha de su barra y una tarea de «Ver los mensajes enviados». El aviso «Mensaje enviado» (tarea 20) no cambia.

## Cómo se cuentan los clics

1. Un clic es activar un enlace, un botón, una pestaña o una opción de un menú o de un filtro. En el celular es un toque. Con teclado, un Enter.
2. Cada flecha continua del diagrama vale 1 clic y las punteadas valen 0. El recorrido de una tarea es una cadena de flechas continuas, de la pantalla de salida a la de llegada.
3. Si la flecha sale de un hexágono, vale desde cualquier pantalla del grupo (tabla de grupos). El recorrido escribe la pantalla concreta de la que parte.
4. Escribir, desplazarse y completar campos no cuentan. El botón que envía, sí.
5. La confirmación cuenta: abrir el diálogo y confirmarlo son 2 clics.
6. Se cuenta hasta el aviso o la pantalla de llegada. Cerrar la hoja de un filtro con «Listo» no suma: el filtro ya se aplicó al elegir la opción.
7. Se toma el camino más corto que ofrece la interfaz. No se escriben URLs ni se usa el «atrás» del navegador. En escritorio y en celular la cuenta da igual.
8. «Desde» es la pantalla donde empieza la tarea. «Inicio» es el de cada rol (D28): Mis postulaciones o Mis proyectos.

**Tope.** Cada tarea tiene un máximo de clics y una letra que dice de dónde sale:

- **L:** lo que fijan los lineamientos (sección 7). «1 más el formulario» se cuenta como 1 clic más los 3 pasos del Stepper.
- **G:** la regla general de la sección 1.1: lo principal de cada rol, a 3 clics o menos desde su inicio.
- **P:** tope propuesto. Ni L ni G lo cubren o no alcanzan. Se explica más abajo.

## Clics por tarea

Cada paso del recorrido es una flecha continua del diagrama, o sale de un hexágono al que pertenece la pantalla anterior. Para revisarlo, seguí el recorrido con el dedo sobre el diagrama.

### Sin sesión

| #   | Tarea                           | Desde                         | Recorrido                                                                                              | Clics | Tope  | Cumple |
| --- | ------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------ | ----- | ----- | ------ |
| 1   | Ver un proyecto destacado       | Portada                       | Portada → Página de proyecto                                                                           | 1     | 3 (G) | Sí     |
| 2   | Explorar todos los proyectos    | Portada                       | Portada → Explorar proyectos                                                                           | 1     | 3 (G) | Sí     |
| 3   | Ingresar (persona colaboradora) | Cualquier pantalla sin sesión | Portada → Ingresar → Mis postulaciones                                                                 | 2     | 3 (G) | Sí     |
| 4   | Ingresar (colectivo)            | Cualquier pantalla sin sesión | Portada → Ingresar → Mis proyectos                                                                     | 2     | 3 (G) | Sí     |
| 5   | Crear una cuenta para colaborar | Portada                       | Portada → Registro (paso 1 de 3) → Registro (paso 2 de 3) → Registro (paso 3 de 3) → Mis postulaciones | 4     | 4 (P) | Sí     |
| 6   | Crear una cuenta de colectivo   | Portada                       | Portada → Registro (paso 1 de 3) → Registro (paso 2 de 3) → Registro (paso 3 de 3) → Mis proyectos     | 4     | 4 (P) | Sí     |

Por «Crear cuenta» de la navegación se suma el clic de elegir el rol (Elegir rol → Registro): son 5.

### Persona colaboradora

| #   | Tarea                                           | Desde                         | Recorrido                                                                                                        | Clics | Tope  | Cumple |
| --- | ----------------------------------------------- | ----------------------------- | ---------------------------------------------------------------------------------------------------------------- | ----- | ----- | ------ |
| 7   | Postularse a un perfil de un proyecto destacado | Portada                       | Portada → Página de proyecto → Confirmación de postulación → Mis postulaciones                                   | 3     | 3 (L) | Sí     |
| 8   | Encontrar un proyecto en Explorar y postularse  | Explorar proyectos            | Explorar proyectos → Página de proyecto → Confirmación de postulación → Mis postulaciones                        | 3     | 3 (L) | Sí     |
| 9   | Postularse sin haber ingresado                  | Portada                       | Portada → Página de proyecto → Ingresar → Confirmación de postulación → Mis postulaciones                        | 4     | 4 (P) | Sí     |
| 10  | Ver el estado de mis postulaciones              | Cualquier pantalla con sesión | Explorar proyectos → Mis postulaciones                                                                           | 1     | 3 (G) | Sí     |
| 11  | Retirar una postulación                         | Inicio de quien colabora      | Mis postulaciones → Diálogo: retirar postulación → Aviso: postulación retirada                                   | 2     | 3 (G) | Sí     |
| 12  | Dar de baja una colaboración                    | Inicio de quien colabora      | Mis postulaciones → Mis colaboraciones → Diálogo: dar de baja mi colaboración → Aviso: colaboración dada de baja | 3     | 3 (L) | Sí     |
| 13  | Ver mi bandeja de mensajes                      | Cualquier pantalla con sesión | Mis postulaciones → Mensajes                                                                                     | 1     | 1 (L) | Sí     |
| 14  | Leer un mensaje                                 | Cualquier pantalla con sesión | Mis postulaciones → Mensajes → Mensaje abierto                                                                   | 2     | 3 (G) | Sí     |
| 15  | Editar mis datos y habilidades                  | Cualquier pantalla con sesión | Mis postulaciones → Menú de cuenta → Mi perfil                                                                   | 2     | 3 (G) | Sí     |

### Colectivo

| #   | Tarea                                | Desde                         | Recorrido                                                                                                                    | Clics | Tope  | Cumple |
| --- | ------------------------------------ | ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ----- | ----- | ------ |
| 16  | Aceptar una postulación              | Inicio del colectivo          | Mis proyectos → Postulaciones recibidas → Aviso: postulación aceptada                                                        | 2     | 2 (L) | Sí     |
| 17  | Rechazar una postulación             | Inicio del colectivo          | Mis proyectos → Postulaciones recibidas → Diálogo: rechazar postulación → Aviso: postulación rechazada                       | 3     | 3 (L) | Sí     |
| 18  | Crear y publicar un proyecto         | Inicio del colectivo          | Mis proyectos → Nuevo proyecto (paso 1 de 3) → Nuevo proyecto (paso 2 de 3) → Nuevo proyecto (paso 3 de 3) → Mis proyectos   | 4     | 4 (L) | Sí     |
| 19  | Buscar colaboradoras por habilidad   | Inicio del colectivo          | Mis proyectos → Buscar colaboradoras → Chip Habilidades abierto → Colaboradoras filtradas                                    | 3     | 3 (L) | Sí     |
| 20  | Enviar un mensaje a una colaboradora | Inicio del colectivo          | Mis proyectos → Buscar colaboradoras → Enviar mensaje (desde la tarjeta, decisión 45) → Aviso: mensaje enviado               | 3     | 3 (G) | Sí     |
| 21  | Ver los contactos del equipo         | Inicio del colectivo          | Mis proyectos → Postulaciones recibidas → Equipo y contactos                                                                 | 2     | 3 (G) | Sí     |
| 22  | Desasociar a una persona del equipo  | Inicio del colectivo          | Mis proyectos → Postulaciones recibidas → Equipo y contactos → Diálogo: desasociar del proyecto → Aviso: persona desasociada | 4     | 4 (P) | Sí     |
| 23  | Editar los datos de mi organización  | Cualquier pantalla con sesión | Mis proyectos → Menú de cuenta → Mi organización                                                                             | 2     | 3 (G) | Sí     |

### Errores

| #   | Tarea                                               | Desde           | Recorrido                                             | Clics | Tope  | Cumple |
| --- | --------------------------------------------------- | --------------- | ----------------------------------------------------- | ----- | ----- | ------ |
| 24  | Salir de un 404                                     | No existe (404) | No existe (404) → Explorar proyectos                  | 1     | 3 (G) | Sí     |
| 25  | Retomar lo que hacía después de que venza la sesión | Sesión vencida  | Sesión vencida → Ingresar → La pantalla donde estabas | 2     | 3 (G) | Sí     |

### Topes y lineamientos

La sección 7 de los [lineamientos](lineamientos-maqueta-iteracion-2.md#7-arquitectura-de-la-información) ya tiene estos topes (decisión de Nico del 14/11).

Las otras tareas con tope P no están en los lineamientos. Crear una cuenta y postularse sin haber ingresado se hacen una sola vez. Desasociar a una persona es secundaria y suma un clic de confirmación. Enviar un mensaje dejó de tener tope P: desde la tarjeta (decisión 45) llega a la pantalla del mensaje en 2 clics y el envío es el tercero, así que entra en el tope general de 3 (G).

### Profundidad

Los lineamientos piden 3 niveles como máximo. Se midió como los clics mínimos desde el inicio de cada rol hasta cada pantalla, y los pasos de un Stepper y los estados de un filtro cuentan como un nivel más.

- Persona colaboradora: la pantalla más honda está a 2 clics (Mi perfil y Confirmación de postulación).
- Colectivo: la más honda está a 3 clics (Nuevo proyecto, paso 3 de 3; Colaboradoras filtradas). Enviar mensaje, desde la tarjeta, queda a 2. Editar proyecto, ahora una sola pantalla, queda a 2 (Mis proyectos → Postulaciones recibidas → Editar proyecto).
- **Editar proyecto cumple el tope de 3.** Decidido el 15/11/2026 (decisión 51): la edición es una sola pantalla, sin pasos, así que no supera el tope.

## Pendientes de validar con el grupo

- **Rutas propuestas.** Son todas menos `/proyectos/:id` y `/catalogo`. Si el grupo cambia una, se cambia acá y en N-107.
- **Buscar colaboradoras y perfil público.** Quedan solo para el colectivo con sesión. En la Entrega 3 eran públicos.
- **Al postular se vuelve a Mis postulaciones**, con un aviso de postulación enviada. D8 no lo dice.
- **Barra en escritorio.** La decisión 22 fija la barra del celular. Se asume que en escritorio los mismos destinos van arriba.
- **Sesión vencida con ruta propia** (`/sesion-vencida`). D9 describe el recorrido, no la ruta.
- **Mensajes del colectivo.** Queda fuera de la barra y del diagrama hasta que entre el extra de mensajes enviados (P2, endpoint nuevo `GET /colectivos/:id/mensajes`). Si entra, se agrega a la barra, al diagrama y a la tabla de clics.
