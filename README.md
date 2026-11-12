# TP Frontend — Código a Voluntad

TP de Desarrollo de Software, UTN FRBA 2C 2026, Grupo 7.
Frontend en React (Vite). Consume la API del repo `ddsw-martes-2c2026-backend-group-7`.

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
