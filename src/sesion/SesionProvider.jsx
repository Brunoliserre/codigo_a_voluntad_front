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
 *   2. Exponer `salir()`: cerrar la sesión en el backend y dejar `usuario: null`. El layout ya lleva a la
 *      portada cuando `salir()` termina.
 *   3. Sumar al valor lo que necesite Ingresar (por ejemplo `entrar(credenciales)`).
 *   4. El 401 de cualquier pedido (sesión vencida, D9) lleva a /sesion-vencida con la ruta de origen.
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
