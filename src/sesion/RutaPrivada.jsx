import { Outlet } from 'react-router-dom';

/**
 * Marca una ruta (o un grupo de rutas) como privada y dice qué roles la pueden ver. En src/rutas.jsx va como
 * `element` de un grupo de rutas (dibuja el <Outlet />) o envolviendo una página (dibuja `children`).
 *
 * HOY solo dibuja lo que envuelve: no protege nada. La protección es de Tomás.
 *
 * TODO(X-09, Tomás): con `useSesion()` (src/sesion/useSesion.js):
 *   - Mientras `cargando`, mostrar un estado de carga (Skeleton), sin redirigir.
 *   - Sin sesión: <Navigate to={`/ingresar?volver=${encodeURIComponent(origen)}`} replace />, donde `origen` es
 *     la ruta actual con su search y su hash. Al ingresar, Ingresar vuelve ahí (mapa del sitio, regla 6), pero
 *     antes pasa el `volver` por destinoSeguro (src/sesion/destinoSeguro.js): si no es una ruta interna del sitio
 *     («//otro.example», «/\otro.example», «https://…»), se ignora y va al inicio del rol. Sin eso, Ingresar es una
 *     redirección abierta.
 *   - Con sesión y un rol que no está en `roles`: <ErrorPage tipo="sin-permiso" /> en el lugar, sin cambiar la
 *     URL (el 403 no tiene ruta). Su «Ir al inicio» lleva al inicio del rol (D28, inicioDe en
 *     src/layout/destinos.js): /mi-actividad/postulaciones, /mis-proyectos o /admin (provisoria).
 *   - Con el rol correcto: lo de ahora.
 *
 * @param {object} props
 * @param {string[]} props.roles Valores de `Rol` (src/lib/enums.js) que pueden ver la ruta. Hoy solo documenta.
 * @param {import('react').ReactNode} [props.children] La página. Sin children, dibuja las rutas hijas.
 */
export default function RutaPrivada(props) {
  return props.children ?? <Outlet />;
}
