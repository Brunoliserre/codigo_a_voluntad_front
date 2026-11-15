import { useEffect } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { ErrorDeApi } from '../../api/cliente.js';
import { errorSinSesion } from '../../api/consulta.js';
import { useEnMuestra } from '../../catalogo/enMuestra.js';
import { usePostulacionesPropias, useRetirarPostulacion } from '../../api/postulaciones.js';
import useToast from '../../components/Toast/useToast.js';
import { ORDENES } from '../../lib/enums.js';
import { CodigoDeError, FRASES } from '../../lib/errores.js';
import useSesion from '../../sesion/useSesion.js';
import TituloDePestana from '../errores/TituloDePestana.jsx';
import ApplicationsView from './ApplicationsView.jsx';
import { pantallaDeError } from './pantallasDeError.js';
import { leerOrden, leerPagina } from './postulaciones.js';

const errorSinPermiso = () =>
  new ErrorDeApi({
    status: 403,
    codigo: CodigoDeError.SIN_PERMISO,
    frase: FRASES.SIN_PERMISO,
    sinRespuesta: false,
    cuerpo: null,
  });

/**
 * Mis postulaciones (N-205, /mi-actividad/postulaciones): la lista de la persona con su estado y el retiro de una
 * pendiente con confirmación. Es el inicio de la persona colaboradora (D28).
 *
 * Esta página es la conexión: lee la página y el orden de la URL (`?pagina=`, `?orden=`), pide con
 * usePostulacionesPropias, retira con useRetirarPostulacion y le pasa todo a ApplicationsView, que dibuja cada
 * estado. Ninguna llamada a la API sale de acá: todo va por los hooks de src/api (N-200).
 *
 * Los contadores y el tramo se calculan en la vista con la misma lista que dibuja (U6). Después de retirar, el hook
 * invalida las postulaciones y el pedido termina cuando la lista ya se volvió a pedir: el contador baja junto con
 * la tarjeta.
 *
 * Sesión: la protección de la ruta y el manejo global del 401 son de X-09 (Tomás), no de esta página. Acá solo se
 * evita quedar cargando para siempre: sin sesión se ve «Tu sesión venció» y con otro rol, «Sin permiso».
 */
export default function MyApplicationsPage() {
  const [parametros, setParametros] = useSearchParams();
  const { pathname, search } = useLocation();
  const { usuario, cargando: cargandoSesion } = useSesion();
  const { mostrar } = useToast();

  const pagina = leerPagina(parametros.get('pagina'));
  const orden = leerOrden(parametros.get('orden'));
  const consulta = usePostulacionesPropias({ pagina, orden });
  const retirar = useRetirarPostulacion();

  // «Más allá de la última página se muestra la última» (lineamientos 4): si la URL pide una que no existe, se
  // reemplaza por la última sin agregar una entrada al historial.
  const ultimaPagina = consulta.data?.totalPaginas ?? 0;
  const fueraDeRango = !consulta.isPlaceholderData && ultimaPagina > 0 && pagina > ultimaPagina;
  useEffect(() => {
    if (!fueraDeRango) return;
    setParametros(
      (anteriores) => {
        const siguientes = new URLSearchParams(anteriores);
        siguientes.set('pagina', String(ultimaPagina));
        return siguientes;
      },
      { replace: true }
    );
  }, [fueraDeRango, ultimaPagina, setParametros]);

  let error = consulta.error ?? null;
  if (!cargandoSesion && !usuario) error = errorSinSesion();
  else if (!cargandoSesion && !usuario?.colaboradoraId) error = errorSinPermiso();
  const pantalla = pantallaDeError(error);

  // El título de la pestaña dice lo mismo que el <h1> de cada estado. En una muestra de /catalogo no se toca.
  const enMuestra = useEnMuestra();
  const tituloDePestana = enMuestra ? null : (pantalla?.titulo ?? 'Mis postulaciones');

  function cambiarOrden(siguiente) {
    setParametros((anteriores) => {
      const siguientes = new URLSearchParams(anteriores);
      siguientes.delete('pagina');
      if (siguiente === ORDENES.RECIENTES) siguientes.delete('orden');
      else siguientes.set('orden', siguiente);
      return siguientes;
    });
  }

  async function retirarPostulacion(postulacion) {
    await retirar.mutateAsync({
      postulacionId: postulacion.id,
      proyectoId: postulacion.proyecto.id,
    });
    mostrar(`Retiraste tu postulación a «${postulacion.proyecto.titulo}»`);
  }

  return (
    <>
      <TituloDePestana titulo={tituloDePestana} />
      <ApplicationsView
        sobre={pantalla || fueraDeRango ? undefined : consulta.data}
        cargando={cargandoSesion || fueraDeRango || (!error && consulta.isPending)}
        actualizando={consulta.isPlaceholderData}
        error={error}
        onReintentar={() => consulta.refetch()}
        reintentando={consulta.isFetching}
        orden={orden}
        onOrdenChange={cambiarOrden}
        onRetirar={retirarPostulacion}
        rutaIngreso={`/ingresar?volver=${encodeURIComponent(pathname + search)}`}
      />
    </>
  );
}
