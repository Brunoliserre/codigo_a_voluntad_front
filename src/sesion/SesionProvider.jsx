import { useMemo } from 'react';
import { SesionContext, VALOR_SIN_SESION } from './SesionContext.js';

/**
 * Provee la sesión a toda la app (va en App.jsx, por fuera del router) y a las muestras de /catalogo.
 *
 * Hoy NO averigua nada: entrega lo que recibe por props y, sin props, no hay sesión. No hay login, cookies,
 * pedidos a la API ni redirecciones (eso es X-09).
 *
 * TODO(X-09, Tomás): reemplazar el interior por la sesión real, sin cambiar la forma del valor:
 *   1. Al montar, pedir GET /api/auth/yo con el cliente de API (X-10). Mientras tanto, `cargando: true`.
 *      Con 200, `usuario` es la respuesta (y, si hace falta, sumarle `nombre` con el dato del perfil).
 *      Con 401, `usuario: null`.
 *   2. Exponer `salir()`: cerrar la sesión en el backend y dejar `usuario: null` como ÚLTIMO paso, cuando el
 *      backend ya respondió. Si el pedido falla, `salir()` rechaza y no toca `usuario`: el menú de cuenta avisa
 *      con un Toast (FRASES.RED) y la sesión sigue. El layout lleva a la portada cuando `salir()` termina; si
 *      `usuario` pasa a null antes, en una ruta privada RutaPrivada podría mandar a /ingresar?volver=… antes que
 *      a la portada.
 *   3. Sumar al valor lo que necesite Ingresar (por ejemplo `entrar(credenciales)`).
 *   4. Un 401 en un pedido hecho con sesión (`usuario` ≠ null), salvo POST /auth/login y GET /auth/yo, lleva a
 *      /sesion-vencida?volver=<ruta de origen> (D9; ficha tomas-login-registro.md). El 401 de GET /auth/yo es
 *      «no hay sesión» (punto 1) y el de POST /auth/login, «los datos no coinciden» (se queda en Ingresar).
 *   Las props `usuario` y `salir` pueden quedar para /catalogo y los tests.
 *
 * @param {object} props
 * @param {object | null} [props.usuario] Usuario con sesión (forma en SesionContext.js) o null.
 * @param {() => (void | Promise<void>)} [props.salir] Qué hacer al tocar «Salir».
 * @param {import('react').ReactNode} props.children
 */
export default function SesionProvider({ usuario = null, salir, children }) {
  const valor = useMemo(
    () => ({ usuario, cargando: false, salir: salir ?? VALOR_SIN_SESION.salir }),
    [usuario, salir]
  );
  return <SesionContext.Provider value={valor}>{children}</SesionContext.Provider>;
}
