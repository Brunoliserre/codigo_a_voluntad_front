# Frontend — guía de desarrollo

TP de Desarrollo de Software, UTN FRBA 2C 2026, Grupo 7.
Frontend en React (Vite). Consume la API del repo [codigo_a_voluntad_back](https://github.com/Brunoliserre/codigo_a_voluntad_back).

## Requisitos

- Node 20.19 o superior
- El backend corriendo en `http://localhost:3000` (ver el README del backend)

## Cómo correrlo

```bash
npm install
npm run dev
```

La app queda en `http://localhost:5173`. Las llamadas a `/api` se reenvían al backend con el proxy
de Vite, así que no hace falta configurar CORS.

## Servir el build desde el backend

En producción no hay servidor de Vite: Express sirve el front y la API desde el mismo origen, así que la cookie
de sesión viaja sola y no hace falta CORS. El backend lee la carpeta del build de `FRONT_DIST` (por defecto
`public/`) y, si tiene un `index.html`, lo sirve: cualquier `GET` que no empiece con `/api` devuelve esa página
y React Router resuelve la ruta en el navegador. Una ruta de `/api` que no existe sigue respondiendo 404 en JSON.

```bash
# En este repo
npm run build

# En el repo del backend (la ruta es la de tu copia de este repo)
FRONT_DIST=../codigo_a_voluntad_front/dist npm start
```

También sirve copiar el contenido de `dist/` a `public/` del backend y arrancar sin la variable. El build no
incluye `/catalogo` ni el service worker de MSW (solo existen en desarrollo): en producción `/catalogo` muestra la 404.

## Scripts

| Script                 | Qué hace                                          |
| ---------------------- | ------------------------------------------------- |
| `npm run dev`          | Levanta el front con recarga automática           |
| `npm run build`        | Genera la versión de producción en `dist/`        |
| `npm test`             | Tests de integración (Vitest + Testing Library)   |
| `npm run e2e`          | Abre Cypress (necesita front y backend corriendo) |
| `npm run lint`         | ESLint                                            |
| `npm run format`       | Prettier (escribe)                                |
| `npm run format:check` | Prettier (solo verifica)                          |

## Stack

React · React Router · TanStack Query · React Hook Form + Zod · Vitest · Cypress
