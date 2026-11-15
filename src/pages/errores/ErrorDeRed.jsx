import Banner from '../../components/Banner/Banner.jsx';
import ErrorPage from '../../components/ErrorPage/ErrorPage.jsx';
import { useEnMuestra, useNivelDeTitulo } from '../../catalogo/enMuestra.js';
import { inicioDe } from '../../layout/destinos.js';
import { FRASES } from '../../lib/errores.js';
import useSesion from '../../sesion/useSesion.js';
import TituloDePestana from './TituloDePestana.jsx';

/**
 * Error de red o del servidor (N-208): falló un pedido y la pantalla no tiene qué mostrar. Dice qué pasó (la
 * `frase` del ErrorDeApi, de src/lib/errores.js, sin códigos ni números de estado) y ofrece «Reintentar». No tiene
 * ruta: reemplaza a la pantalla, o a una parte de ella, sin cambiar la URL. No pide nada a la API: quien lo usa
 * pasa el error y el reintento de su hook (`refetch`).
 *
 * Dos variantes (`variante`):
 * - `'pagina'` (por defecto): la pantalla entera. <h1> + qué pasó + «Reintentar» e «Ir al inicio». Va dentro del
 *   <main> y de un Router; le da el foco al <h1> al montarse y pone el título de la pestaña. Es un ErrorPage
 *   (`tipo="red"`) con el título y la frase de acá: la lógica de «No sabemos si se guardó» queda en este archivo.
 * - `'banner'`: un aviso dentro de la pantalla, que sigue a la vista (Banner, role="alert": montalo recién cuando
 *   falla, no antes). Es el estado «Error de red» de la tabla de estados de los lineamientos; en un formulario,
 *   lo escrito no se pierde porque la pantalla no se desmonta.
 *
 * En una muestra de /catalogo la página baja el título a <h3>, no mueve el foco ni toca la pestaña
 * (src/catalogo/enMuestra.js).
 *
 * Cuando el pedido era un envío y se cortó la conexión (`FRASES.CORTE_AL_ENVIAR`), el título dice «No sabemos si
 * se guardó»: nunca se afirma que se guardó ni que no (lineamientos 4).
 *
 * Props
 * - `error`          el error del hook. Con `frase` (un ErrorDeApi) se muestra esa; otro error, la frase de error
 *                    inesperado; sin error, la de red (FRASES.RED).
 * - `onReintentar`   si está, aparece «Reintentar». Sin él, la página deja solo «Ir al inicio».
 * - `reintentando`   mientras se reintenta (`isFetching` del hook): el botón dice «Reintentando…» y no responde.
 * - `textoReintentar` por defecto «Reintentar».
 * - `titulo`         reemplaza el título (por defecto, «No pudimos cargar esta página» o, en banner, «No pudimos
 *                    cargar esta sección»).
 * - `rutaInicio`     por defecto, el inicio del rol de la sesión.
 * - `tituloPestana`  solo en la página; por defecto, el título. `null`: no toca la pestaña.
 * - `anuncio`        solo en el banner; el de Banner.
 *
 * @example
 *   const { data, error, isError, refetch, isFetching } = useProyecto(id);
 *   if (isError) return <ErrorDeRed error={error} onReintentar={refetch} reintentando={isFetching} />;
 */
export default function ErrorDeRed({
  variante = 'pagina',
  error,
  onReintentar,
  reintentando = false,
  textoReintentar = 'Reintentar',
  titulo,
  rutaInicio,
  tituloPestana,
  anuncio,
}) {
  const { usuario } = useSesion();
  const enMuestra = useEnMuestra();
  const nivelTitulo = useNivelDeTitulo(1);
  const enPagina = variante !== 'banner';

  const frase = error ? (error.frase ?? FRASES.INESPERADO) : FRASES.RED;
  const cortado = frase === FRASES.CORTE_AL_ENVIAR;
  const porDefecto = enPagina ? 'No pudimos cargar esta página' : 'No pudimos cargar esta sección';
  const textoTitulo = titulo ?? (cortado ? 'No sabemos si se guardó' : porDefecto);

  if (!enPagina) {
    return (
      <Banner
        titulo={textoTitulo}
        onReintentar={onReintentar}
        textoReintentar={textoReintentar}
        reintentando={reintentando}
        anuncio={anuncio}
      >
        <p>{frase}</p>
      </Banner>
    );
  }

  return (
    <>
      <TituloDePestana titulo={tituloPestana === undefined ? textoTitulo : tituloPestana} />
      <ErrorPage
        tipo="red"
        titulo={textoTitulo}
        descripcion={frase}
        onReintentar={onReintentar}
        reintentando={reintentando}
        textoReintentar={textoReintentar}
        rutaInicio={rutaInicio ?? inicioDe(usuario?.rol)}
        nivelTitulo={nivelTitulo}
        enfocar={!enMuestra}
      />
    </>
  );
}
