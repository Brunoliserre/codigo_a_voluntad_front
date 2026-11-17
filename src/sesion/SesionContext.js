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
 * - `cargando`: `true` mientras se averigua si hay sesión (GET /api/auth/yo al cargar la app).
 * - `vencida`: `true` si la sesión se cortó por un 401 a mitad de uso (JWT vencido). RutaPrivada lleva entonces a
 *   /sesion-vencida en vez de a /ingresar. Vuelve a `false` al entrar o salir.
 * - `entrar({ email, password })`: inicia la sesión (POST /api/auth/login) y resuelve con el usuario. Si los datos
 *   no coinciden, rechaza con un ErrorDeApi con status 401.
 * - `registrar(datos)`: crea la cuenta con su perfil (POST /api/auth/registro, el body del backend) y deja la sesión
 *   iniciada. Rechaza con un ErrorDeApi (409 si el email ya está en uso).
 * - `salir()`: cierra la sesión. Puede devolver una promesa; el layout la espera y después lleva a la portada.
 *   Si rechaza, el menú de cuenta muestra un Toast con FRASES.RED y no navega.
 */
export const VALOR_SIN_SESION = Object.freeze({
  usuario: null,
  cargando: false,
  vencida: false,
  entrar: async () => {
    throw new Error('entrar() necesita un <SesionProvider>');
  },
  registrar: async () => {
    throw new Error('registrar() necesita un <SesionProvider>');
  },
  salir: async () => {},
});

export const SesionContext = createContext(VALOR_SIN_SESION);
