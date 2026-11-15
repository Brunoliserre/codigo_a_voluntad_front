import { useSearchParams } from 'react-router-dom';
import { useEnMuestra, useNivelDeTitulo } from '../../catalogo/enMuestra.js';
import ErrorPage from '../../components/ErrorPage/ErrorPage.jsx';
import { inicioDe } from '../../layout/destinos.js';
import destinoSeguro from '../../sesion/destinoSeguro.js';
import useSesion from '../../sesion/useSesion.js';
import TituloDePestana from './TituloDePestana.jsx';

// Lo que dice la pantalla (lineamientos 5.2). Sin `volver` no se promete volver a ningún lado, y la nota sobre lo
// escrito en un formulario va en condicional: esta pantalla no sabe si la de origen guardó un borrador (D9).
const MOTIVO = 'La sesión dura un tiempo limitado y ya pasó.';
const CON_ORIGEN = `${MOTIVO} Ingresá de nuevo y volvés a la página donde estabas. Si estabas completando un formulario, al volver revisá si lo que escribiste sigue ahí.`;
const SIN_ORIGEN = `${MOTIVO} Ingresá de nuevo para seguir.`;

/**
 * Sesión vencida (D9, N-208): /sesion-vencida. Avisa, lleva a Ingresar y, si se sabe de dónde venía la persona,
 * le promete volver ahí. Es solo la pantalla: NO tiene lógica de sesión ni detecta el 401 (eso es de X-09 y X-10:
 * el manejo global del 401 lleva acá con `?volver=<ruta de origen>`; el borrador del formulario en
 * `sessionStorage` lo guarda y lo repone cada formulario, no esta pantalla).
 *
 * - «Ingresar de nuevo» lleva a `/ingresar?volver=<ruta de origen>`, y Ingresar vuelve ahí. El `volver` se valida
 *   con destinoSeguro (src/sesion/destinoSeguro.js): solo vale una ruta interna del sitio; si no, se ignora, el
 *   botón lleva a `/ingresar` y el texto no promete volver a ningún lado (sin redirección abierta).
 * - «Ir al inicio» lleva al inicio del rol de la sesión (D28) o, sin sesión, a la portada.
 * - Sobre ErrorPage (`tipo="sesion-vencida"`): pone el <h1> «Tu sesión venció» y le da el foco al montarse. La
 *   pestaña dice «Sesión vencida» (el nombre del mapa del sitio). En una muestra de /catalogo baja el título a
 *   <h3>, no mueve el foco ni toca la pestaña (src/catalogo/enMuestra.js).
 *
 * Props (todas opcionales)
 * - `volver`         la ruta de origen, si no viene en la URL (la usa ErrorDePantalla para un 401).
 *                    Por defecto, el `?volver=` de la URL. También se valida.
 * - `nivelTitulo`, `enfocar`, `sinEncabezado`  como en NoExiste: nivel en la app (1), `false` para no mover el
 *                    foco, título en un párrafo bajo el <h1> de la pantalla.
 * - `rutaInicio`     por defecto, el inicio del rol.
 * - `tituloPestana`  por defecto «Sesión vencida». `null`: no toca la pestaña.
 */
export default function SesionVencida({
  volver: volverPedido,
  rutaInicio,
  tituloPestana = 'Sesión vencida',
  nivelTitulo = 1,
  enfocar = true,
  sinEncabezado = false,
}) {
  const [parametros] = useSearchParams();
  const { usuario } = useSesion();
  const enMuestra = useEnMuestra();
  const nivel = useNivelDeTitulo(nivelTitulo);
  const volver = destinoSeguro(volverPedido ?? parametros.get('volver'));
  return (
    <>
      <TituloDePestana titulo={tituloPestana} />
      <ErrorPage
        tipo="sesion-vencida"
        descripcion={volver ? CON_ORIGEN : SIN_ORIGEN}
        rutaIngreso={volver ? `/ingresar?volver=${encodeURIComponent(volver)}` : '/ingresar'}
        rutaInicio={rutaInicio ?? inicioDe(usuario?.rol)}
        nivelTitulo={nivel}
        sinEncabezado={sinEncabezado}
        enfocar={enfocar && !enMuestra}
      />
    </>
  );
}
