import { useLocation } from 'react-router-dom';
import ErrorDeRed from './ErrorDeRed.jsx';
import NoExiste from './NoExiste.jsx';
import SesionVencida from './SesionVencida.jsx';
import SinPermiso from './SinPermiso.jsx';

/**
 * Elige la página de error que corresponde al error de un hook de src/api (ErrorDeApi): una pantalla con datos
 * escribe una sola línea y no repite el `switch`.
 *
 * | `error.status`  | Se dibuja                                                                              |
 * | --------------- | -------------------------------------------------------------------------------------- |
 * | 401             | SesionVencida, con la ruta actual como origen (el manejo global del 401 de X-09 llevará |
 * |                 | a /sesion-vencida antes; mientras tanto, llega por acá)                                |
 * | 403             | SinPermiso                                                                             |
 * | 404             | NoExiste                                                                               |
 * | otro, o ninguno | ErrorDeRed (red caída, 5xx, un error que no es de la API)                              |
 *
 * Props
 * - `error`, `onReintentar`, `reintentando`  los de ErrorDeRed. `onReintentar` y `reintentando` solo los usa ese.
 * - `noExiste`   `{ titulo, descripcion, acciones }` para la 404 de un recurso concreto («No encontramos este
 *                proyecto»). Sin él, la 404 genérica.
 * - el resto     (`rutaInicio`, `tituloPestana`, `nivelTitulo`, `enfocar`) pasa a la página que se dibuje.
 *
 * @example
 *   const proyecto = useProyecto(id);
 *   if (proyecto.isError) {
 *     return (
 *       <ErrorDePantalla
 *         error={proyecto.error}
 *         onReintentar={proyecto.refetch}
 *         reintentando={proyecto.isFetching}
 *         noExiste={{ titulo: 'No encontramos este proyecto' }}
 *       />
 *     );
 *   }
 */
export default function ErrorDePantalla({
  error,
  onReintentar,
  reintentando,
  noExiste,
  ...paginas
}) {
  const { pathname, search, hash } = useLocation();
  switch (error?.status) {
    case 401:
      return <SesionVencida volver={`${pathname}${search}${hash}`} {...paginas} />;
    case 403:
      return <SinPermiso {...paginas} />;
    case 404:
      return <NoExiste {...noExiste} {...paginas} />;
    default:
      return (
        <ErrorDeRed
          error={error}
          onReintentar={onReintentar}
          reintentando={reintentando}
          {...paginas}
        />
      );
  }
}
