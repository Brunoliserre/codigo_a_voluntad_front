import { createContext } from 'react';

/**
 * Punto de enganche de la sesión en el front (N-106, N-107). La sesión real (login, GET /api/auth/yo, rutas
 * privadas y manejo del 401) es de Tomás (X-09): este módulo solo fija la forma que leen el layout y las rutas.
 *
 * Valor del contexto:
 * - `usuario`: `null` sin sesión, o el usuario con la forma de GET /api/auth/yo
 *   `{ id, email, rol, colectivoId, colaboradoraId }`, más un `nombre` opcional para mostrar (el nickname o
 *   el nombre de la persona colaboradora, o el nombre del colectivo). Sin `nombre`, el layout muestra el email.
 *   `rol` es un valor de `Rol` (src/lib/enums.js): 'COLABORADORA', 'COLECTIVO' o 'ADMIN'.
 * - `cargando`: `true` mientras se averigua si hay sesión (hoy siempre `false`).
 * - `salir()`: cierra la sesión. Puede devolver una promesa; el layout la espera y después lleva a la portada.
 *   Si rechaza, el menú de cuenta muestra un Toast con FRASES.RED y no navega.
 */
export const VALOR_SIN_SESION = Object.freeze({
  usuario: null,
  cargando: false,
  salir: async () => {},
});

export const SesionContext = createContext(VALOR_SIN_SESION);
