import { useLocation } from 'react-router-dom';
import ErrorDeRed from './ErrorDeRed.jsx';
import NoExiste from './NoExiste.jsx';
import SesionVencida from './SesionVencida.jsx';
import SinPermiso from './SinPermiso.jsx';
import { tipoDeError } from './tipoDeError.js';

/**
 * Elige la página de error que corresponde al error de un hook de src/api (ErrorDeApi). Es la forma única de dibujar
 * un error en una pantalla con datos: la pantalla escribe una sola línea y no repite el `switch` ni arma ErrorPage a
 * mano. La regla es la de tipoDeError (tipoDeError.js):
 *
 * | `error.status`                    | Se dibuja                                                                |
 * | --------------------------------- | ------------------------------------------------------------------------ |
 * | 401                               | SesionVencida, con la ruta actual (path, query y hash) como origen       |
 * | 403                               | SinPermiso, con «Ingresar con otra cuenta» de vuelta a la ruta actual    |
 * | 404                               | NoExiste                                                                 |
 * | 400 con `tratar400ComoNoExiste`   | NoExiste (un id con forma inválida en el enlace)                         |
 * | otro, o ninguno                   | ErrorDeRed (red caída, 5xx, un 400 sin la opción, un error que no es de  |
 * |                                   | la API), como página o como aviso                                        |
 *
 * Cada página pone el título de la pestaña, el <h1> (o el nivel que se le pase) y se lleva el foco; en una muestra
 * de /catalogo baja el título dos niveles, no mueve el foco ni toca la pestaña (src/catalogo/enMuestra.js). La
 * pantalla que dibuja esto en lugar de su contenido no pone además su propio TituloDePestana: con dos a la vez gana
 * el último que se montó o cambió (TituloDePestana), y la pestaña dependería del orden.
 *
 * Props comunes (van a la página que se dibuje)
 * - `error`                   el del hook (`consulta.error`).
 * - `recurso`                 lo que se pidió, con su demostrativo: «este proyecto», «este perfil», «tu bandeja».
 *                             Arma los títulos: «No encontramos este proyecto», «No tenés permiso para ver este
 *                             proyecto», «No pudimos cargar este proyecto». Por defecto, los de «esta página».
 * - `tratar400ComoNoExiste`   `true` para un pedido por id de la URL: el 400 del backend (id inválido) se muestra
 *                             como no existe. Por defecto `false`: un 400 va a ErrorDeRed con su frase.
 * - `onReintentar`, `reintentando`, `textoReintentar`  solo para ErrorDeRed (`refetch` e `isFetching`).
 * - `nivelTitulo`             el nivel del título en la app: 1 por defecto (el error reemplaza a la pantalla); dentro
 *                             de una sección, el que le toque (2, 3…). En una muestra baja dos solo: no pases un
 *                             nivel ya corregido con useNivelDeTitulo.
 * - `enfocar`                 `false` para no mover el foco al montar (por ejemplo, cuando el error ocupa una
 *                             parte de la pantalla y el foco tiene que quedar donde está).
 * - `sinEncabezado`           el título del error va en un párrafo destacado y no en un encabezado: para cuando la
 *                             pantalla ya dibujó su <h1> y el error ocupa el cuerpo.
 * - `rutaInicio`              por defecto, el inicio del rol de la sesión.
 * - `tituloPestana`           por defecto, el de cada página. `null`: no toca la pestaña (la pantalla pone la suya).
 * - `volver`                  solo 401: la ruta de origen. Por defecto, la actual con su query (`?pagina=`, filtros)
 *                             y su hash: «Ingresar de nuevo» lleva a `/ingresar?volver=<ruta>`.
 * - `rutaIngreso`             solo 403: el «Ingresar con otra cuenta». Por defecto, `/ingresar?volver=<ruta>` con
 *                             la ruta actual (path, query y hash, codificada), como el `volver` del 401.
 *
 * Por caso (se suman encima de las comunes y ganan sobre ellas)
 * - `noExiste`        `{ titulo, descripcion, acciones, rutaExplorar, … }` para la 404 de un recurso concreto.
 * - `sinPermiso`      `{ titulo, descripcion, acciones, … }` para la 403.
 * - `sesionVencida`   `{ volver, … }` para la 401.
 * - `red`             `{ variante: 'banner', titulo, anuncio, … }` para el resto. Con `variante: 'banner'` el error
 *                     va en un aviso (Banner con «Reintentar») y lo demás de la pantalla sigue a la vista; sin ella,
 *                     una página.
 *
 * @example
 *   // Una pantalla entera, por id de la URL
 *   const proyecto = useProyecto(id);
 *   if (proyecto.isError) {
 *     return (
 *       <ErrorDePantalla
 *         error={proyecto.error}
 *         recurso="este proyecto"
 *         tratar400ComoNoExiste
 *         onReintentar={proyecto.refetch}
 *         reintentando={proyecto.isFetching}
 *         noExiste={{ descripcion: 'Puede que el colectivo lo haya eliminado o que el enlace esté incompleto.' }}
 *       />
 *     );
 *   }
 *
 *   // Una sección: el título es <h2>, no se lleva el foco y la red va en un aviso
 *   <ErrorDePantalla error={lista.error} recurso="tus mensajes" nivelTitulo={2} enfocar={false}
 *     onReintentar={reintentar} reintentando={lista.isFetching} red={{ variante: 'banner' }} />
 */
export default function ErrorDePantalla({
  error,
  tratar400ComoNoExiste = false,
  onReintentar,
  reintentando,
  textoReintentar,
  volver,
  rutaIngreso,
  noExiste,
  sinPermiso,
  sesionVencida,
  red,
  ...comunes
}) {
  const { pathname, search, hash } = useLocation();
  const actual = `${pathname}${search}${hash}`;
  switch (tipoDeError(error, { tratar400ComoNoExiste })) {
    case 'sesion-vencida':
      // `recurso` no cambia nada acá: el título de la sesión vencida es siempre el mismo
      return <SesionVencida volver={volver ?? actual} {...comunes} {...sesionVencida} />;
    case 'sin-permiso':
      return (
        <SinPermiso
          rutaIngreso={rutaIngreso ?? `/ingresar?volver=${encodeURIComponent(actual)}`}
          {...comunes}
          {...sinPermiso}
        />
      );
    case 'no-existe':
      return <NoExiste {...comunes} {...noExiste} />;
    default:
      return (
        <ErrorDeRed
          error={error}
          onReintentar={onReintentar}
          reintentando={reintentando}
          textoReintentar={textoReintentar}
          {...comunes}
          {...red}
        />
      );
  }
}
