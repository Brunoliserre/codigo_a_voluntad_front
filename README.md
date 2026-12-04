# Código a Voluntad — Front

Plataforma que conecta **colectivos y organizaciones sociales** que necesitan software con **personas
desarrolladoras** que quieren colaborar de forma voluntaria. Los colectivos publican proyectos con los perfiles
que buscan y un cupo para cada uno. Las colaboradoras exploran proyectos, se postulan y se suman al equipo.

Este repo es la **aplicación web**. La API está en
[codigo_a_voluntad_back](https://github.com/Brunoliserre/codigo_a_voluntad_back).

Trabajo Práctico Integrador de **Desarrollo de Software** (UTN FRBA, 2.º cuatrimestre de 2026), hecho en equipo.

## Demo

**https://codigo-a-voluntad-front.vercel.app**

La API está en el plan gratuito de Render y se duerme si nadie la usa. Si la primera carga falla o tarda,
esperá un minuto y recargá.

Cuentas de prueba, todas con la contraseña `demo1234`:

| Rol          | Email                     | Para probar                                            |
| ------------ | ------------------------- | ------------------------------------------------------ |
| Colectivo    | `laura@comedoralegre.org` | Crear y editar proyectos, revisar postulaciones        |
| Colaboradora | `lucia.gomez@mail.com`    | Explorar proyectos, postularse, ver sus colaboraciones |

## Qué se puede hacer

- **Explorar proyectos** con filtros por habilidad, provincia y estado. Los filtros viven en la URL, así que se
  pueden compartir. También se pueden ver en un mapa con la cantidad de proyectos por provincia.
- **Postularse** a un perfil de un proyecto, opcionalmente de forma anónima, y seguir el estado de cada
  postulación.
- **Gestionar proyectos** como colectivo: alta en tres pasos con borrador, perfiles con cupo, postulaciones
  recibidas, equipo, avance y logros.
- **Buscar personas** por habilidad, ver su perfil público y mandarles mensajes respetando sus preferencias de
  contacto.
- **Panel de administración** con los colectivos, las personas registradas y el alta de habilidades.

## Stack

**React 19** · **Vite** · **React Router 7** · **TanStack Query** · **React Hook Form** + **Zod** · **Radix UI** ·
**Leaflet** · **Vitest** + Testing Library + **MSW** · **Cypress** + axe · **GitHub Actions**

Desplegado en **Vercel**. Vercel reenvía las llamadas a `/api` a la API en Render, así que para el navegador todo
sale del mismo origen: la cookie de sesión (httpOnly) funciona sin CORS.

## Lo más interesante

- **Estado del servidor con TanStack Query.** Caché, invalidación después de cada cambio y limpieza al cerrar
  sesión.
- **Formularios validados con Zod.** Los esquemas se testean aparte, y los errores de la API se muestran según su
  `codigo` estable, no según el texto del mensaje.
- **Accesibilidad como requisito.** El CI corre Cypress + axe sobre un catálogo de componentes en cinco anchos
  (de 320 a 1920 px), en tema claro y oscuro. Falla si algo desborda, si un control mide menos de 44 px o si axe
  encuentra problemas serios.
- **Catálogo de componentes en desarrollo** con datos simulados por MSW. Un plugin de Vite y un paso del CI
  aseguran que ni el catálogo ni los mocks lleguen al build de producción.
- **120 archivos de tests** con Vitest y Testing Library, más pruebas end-to-end con Cypress de los flujos
  completos (postularse y aceptar, navegación por rol).

## Cómo correrlo

Necesita la [API](https://github.com/Brunoliserre/codigo_a_voluntad_back) corriendo en `http://localhost:3000`.

```bash
npm install
npm run dev
```

La app queda en `http://localhost:5173`. Vite reenvía `/api` a la API.

| Script          | Qué hace                             |
| --------------- | ------------------------------------ |
| `npm test`      | Tests con Vitest                     |
| `npm run e2e`   | Cypress (necesita el front y la API) |
| `npm run build` | Build de producción en `dist/`       |
| `npm run lint`  | ESLint                               |

## Documentación

- [Guía de desarrollo](docs/desarrollo.md): build, scripts y cómo servir el front desde la API.
- [Decisiones de UX y mapa del sitio](docs/ux/).
- [Requerimientos no funcionales](docs/justificacion-requerimientos-no-funcionales.md).

## Equipo

- **Bruno Liserre** ([@Brunoliserre](https://github.com/Brunoliserre))
- **Nicolás Delorte** ([@ndelorte](https://github.com/ndelorte))
- **Tomás Masia** ([@TomasMasia](https://github.com/TomasMasia))

Con el acompañamiento de la cátedra, en particular **María Belén Tripodi** y **Facundo Semmartin**.

### Mi parte en este repo

Setup inicial del proyecto (Vite, Vitest, Cypress y CI), toda la gestión de proyectos del colectivo (alta en tres
pasos, edición, perfiles y cupos, avance, logros y finalización), la búsqueda de personas, el perfil público y el
envío de mensajes.
