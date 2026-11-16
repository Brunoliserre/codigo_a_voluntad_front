import Encabezado from '../../catalogo/Encabezado.jsx';
import Skeleton from '../../components/Skeleton/Skeleton.jsx';
import ErrorDePantalla from '../errores/ErrorDePantalla.jsx';
import TituloDePestana from '../errores/TituloDePestana.jsx';
import { tipoDeError } from '../errores/tipoDeError.js';
import styles from './MiCuenta.module.css';

/**
 * El marco de Mi perfil y Mi organización: la pestaña, el <h1> y la bajada, y abajo el formulario (`children`) o lo que
 * va mientras no hay datos (fichas, sección 5). El <h1> es el mismo mientras carga y después: el Layout le da el foco
 * al llegar a la página y, si se reemplazara al cargar, el foco se perdería.
 *
 * - Cargando (`children` null y sin error): un Skeleton debajo del título.
 * - Error de red o del servidor: un aviso con «Reintentar» («No pudimos cargar tu perfil»).
 * - 401, 403 y 404 reemplazan la pantalla (ErrorDePantalla). No deberían pasar: el id sale de la sesión y RutaPrivada
 *   ya deja afuera al otro rol.
 *
 * @param {object} props
 * @param {string} props.titulo «Mi perfil» o «Mi organización».
 * @param {string} [props.bajada]
 * @param {string} props.recurso Para los textos de carga y de error: «tu perfil», «los datos del colectivo».
 * @param {unknown} [props.error] El primero de los errores de las consultas.
 * @param {() => void} props.reintentar
 * @param {boolean} [props.reintentando]
 * @param {boolean} [props.enfocar]
 * @param {import('react').ReactNode} [props.children] El formulario, cuando ya están los datos.
 */
export default function PantallaDeCuenta({
  titulo,
  bajada,
  recurso,
  error,
  reintentar,
  reintentando,
  enfocar = true,
  children,
}) {
  if (error && tipoDeError(error) !== 'red') {
    return <ErrorDePantalla error={error} recurso={recurso} enfocar={enfocar} />;
  }
  return (
    <div className={styles.pantalla}>
      <TituloDePestana titulo={titulo} />
      <Encabezado nivel={1} className={styles.titulo}>
        {titulo}
      </Encabezado>
      {bajada && <p className={styles.bajada}>{bajada}</p>}
      {error ? (
        <ErrorDePantalla
          error={error}
          recurso={recurso}
          onReintentar={reintentar}
          reintentando={reintentando}
          red={{ variante: 'banner' }}
          enfocar={enfocar}
        />
      ) : (
        (children ?? <Skeleton etiqueta={`Cargando ${recurso}…`} forma="lineas" cantidad={8} />)
      )}
    </div>
  );
}
