import { Navigate, Outlet, useLocation } from 'react-router-dom';
import ErrorPage from '../components/ErrorPage/ErrorPage.jsx';
import Skeleton from '../components/Skeleton/Skeleton.jsx';
import { inicioDe } from '../layout/destinos.js';
import useTituloDocumento from '../layout/useTituloDocumento.js';
import useSesion from './useSesion.js';

/**
 * Marca una ruta (o un grupo de rutas) como privada y dice qué roles la pueden ver. En src/rutas.jsx va como
 * `element` de un grupo de rutas (dibuja el <Outlet />) o envolviendo una página (dibuja `children`).
 *
 * - Mientras se averigua la sesión: un esqueleto, sin redirigir (si no, recargar una página privada mandaría a
 *   Ingresar antes de que llegue GET /api/auth/yo).
 * - Sin sesión: va a `/ingresar?volver=<ruta actual con su search y su hash>`, con `replace` para que «atrás» no
 *   vuelva a la ruta privada. Ingresar pasa el `volver` por destinoSeguro antes de usarlo. Si la sesión se cortó
 *   por un 401 (`vencida`), va a `/sesion-vencida?volver=…`, que dice qué pasó y lleva a Ingresar (D9).
 * - Con sesión y otro rol: «Sin permiso» (ErrorPage) en el lugar, sin cambiar la URL (el 403 no tiene ruta). Su
 *   «Ir al inicio» lleva al inicio del rol (D28).
 * - Con el rol correcto: la página.
 *
 * @param {object} props
 * @param {string[]} props.roles Valores de `Rol` (src/lib/enums.js) que pueden ver la ruta.
 * @param {import('react').ReactNode} [props.children] La página. Sin children, dibuja las rutas hijas.
 */
export default function RutaPrivada({ roles, children }) {
  const { usuario, cargando, vencida } = useSesion();
  const { pathname, search, hash } = useLocation();

  if (cargando) return <Skeleton cargando etiqueta="Cargando tu sesión…" forma="lineas" />;

  if (!usuario) {
    const volver = encodeURIComponent(`${pathname}${search}${hash}`);
    const destino = vencida ? '/sesion-vencida' : '/ingresar';
    return <Navigate to={`${destino}?volver=${volver}`} replace />;
  }

  if (!roles.includes(usuario.rol)) return <SinPermiso rol={usuario.rol} />;

  return children ?? <Outlet />;
}

function SinPermiso({ rol }) {
  useTituloDocumento('Sin permiso');
  return <ErrorPage tipo="sin-permiso" rutaInicio={inicioDe(rol)} />;
}
