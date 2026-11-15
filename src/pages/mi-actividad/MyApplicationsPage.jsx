import { useSearchParams } from 'react-router-dom';
import { ErrorDeApi } from '../../api/cliente.js';
import { errorSinSesion } from '../../api/consulta.js';
import { usePostulacionesPropias, useRetirarPostulacion } from '../../api/postulaciones.js';
import { leerPagina, tramoDe } from '../../components/Pagination/paginas.js';
import usePaginaEnRango from '../../components/Pagination/usePaginaEnRango.js';
import useToast from '../../components/Toast/useToast.js';
import { ORDENES } from '../../lib/enums.js';
import { CodigoDeError, FRASES } from '../../lib/errores.js';
import useSesion from '../../sesion/useSesion.js';
import TituloDePestana from '../errores/TituloDePestana.jsx';
import { tipoDeError } from '../errores/tipoDeError.js';
import ApplicationsView from './ApplicationsView.jsx';
import { leerOrden } from './postulaciones.js';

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
 * Esta página es la conexión: lee la página y el orden de la URL (`?pagina=` con leerPagina y usePaginaEnRango de
 * src/components/Pagination, `?orden=`), pide con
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
  const busqueda = useSearchParams();
  const [parametros, setParametros] = busqueda;
  const { usuario, cargando: cargandoSesion } = useSesion();
  const { mostrar } = useToast();

  const orden = leerOrden(parametros.get('orden'));
  const consulta = usePostulacionesPropias({ pagina: leerPagina(parametros), orden });
  const retirar = useRetirarPostulacion();

  // «Más allá de la última página se muestra la última» (lineamientos 4): usePaginaEnRango reemplaza la URL sin
  // sumar una entrada al historial; mientras tanto se sigue cargando. También mientras la página corregida llega con
  // la de antes como placeholder: hay postulaciones pero ninguna en esa página (sin tramo).
  const { fueraDeRango } = usePaginaEnRango(consulta.data, busqueda);
  const corrigiendo = fueraDeRango || (consulta.data?.total > 0 && !tramoDe(consulta.data));

  let error = consulta.error ?? null;
  if (!cargandoSesion && !usuario) error = errorSinSesion();
  else if (!cargandoSesion && !usuario?.colaboradoraId) error = errorSinPermiso();
  // 401, 403 y 404 reemplazan la pantalla: la página de error pone el título de la pestaña (con dos a la vez
  // gana el último que se montó o cambió: TituloDePestana). La red y el servidor van en un aviso y la pestaña sigue diciendo «Mis postulaciones».
  const reemplaza = error !== null && tipoDeError(error) !== 'red';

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
      <TituloDePestana titulo={reemplaza ? null : 'Mis postulaciones'} />
      <ApplicationsView
        sobre={reemplaza || corrigiendo ? undefined : consulta.data}
        cargando={cargandoSesion || corrigiendo || (!error && consulta.isPending)}
        actualizando={consulta.isPlaceholderData}
        error={error}
        onReintentar={() => consulta.refetch()}
        reintentando={consulta.isFetching}
        orden={orden}
        onOrdenChange={cambiarOrden}
        onRetirar={retirarPostulacion}
      />
    </>
  );
}
