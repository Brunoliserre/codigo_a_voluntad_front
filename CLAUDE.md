# Código a Voluntad — Frontend

TP de Desarrollo de Software, UTN FRBA 2C 2026, Grupo 7.
Vite + React (JavaScript, ESM). Código y nombres en castellano.
El backend vive en otro repo (`ddsw-martes-2c2026-backend-group-7`): su Swagger (`/api/docs`) y su
colección de Postman son el contrato de la API.

## Stack

React Router · TanStack Query (datos del servidor) · React Hook Form + Zod (formularios) ·
Vitest + Testing Library (tests de integración) · Cypress (E2E) · ESLint + Prettier.

## Convenciones

- Imports con extensión (`./App.jsx`), como pide ESM.
- Estado del servidor con TanStack Query; no copiarlo a `useState`.
- Formularios con React Hook Form y schemas de Zod. Las reglas de validación tienen que coincidir
  con las del backend (`src/schemas/` de ese repo): ante la duda manda el backend.
- La sesión es una cookie JWT httpOnly: todo `fetch` a la API va con `credentials: 'include'`.
  El front nunca ve ni guarda el token.
- Las rutas de la API se llaman siempre con el prefijo `/api`. En desarrollo el proxy de Vite las
  reenvía a `http://localhost:3000`, así que no se escribe la URL del backend en el código.
- Una persona anónima (`anonima: true`) no se muestra con nombre fuera de donde el backend lo permite:
  el front muestra lo que la API devuelve, sin reconstruirlo.

## Tests

- Vitest con `jsdom`; los componentes se prueban con Testing Library, desde lo que ve la usuaria.
- Verificar lo que se ve y el estado, no los detalles internos ni las interacciones.
- Cypress en `cypress/e2e/`. Necesita el backend corriendo (con base en memoria o de prueba,
  **nunca contra Atlas**).

## Flujo de trabajo

Igual que el backend: `feat/...` → PR a `dev` → `main`. No se commitea directo a `dev` ni a `main`.

## Scripts

`npm run dev` · `npm test` · `npm run lint` · `npm run format` · `npm run build` · `npm run e2e`
