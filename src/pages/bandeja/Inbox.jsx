import { useRef, useState } from 'react';
import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom';
import { useMarcarLeido, useMensajes, useMensajesNoLeidos } from '../../api/mensajes.js';
import Encabezado from '../../catalogo/Encabezado.jsx';
import { useEnMuestra, useNivelDeTitulo } from '../../catalogo/enMuestra.js';
import Banner from '../../components/Banner/Banner.jsx';
import Button from '../../components/Button/Button.jsx';
import EmptyState from '../../components/EmptyState/EmptyState.jsx';
import ErrorPage from '../../components/ErrorPage/ErrorPage.jsx';
import MessageItem from '../../components/MessageItem/MessageItem.jsx';
import Pagination from '../../components/Pagination/Pagination.jsx';
import { enlaceAPagina } from '../../components/Pagination/paginas.js';
import Skeleton from '../../components/Skeleton/Skeleton.jsx';
import { inicioDe } from '../../layout/destinos.js';
import useTituloDocumento from '../../layout/useTituloDocumento.js';
import { cantidadDe, textoTramo } from '../../lib/formato.js';
import useSesion from '../../sesion/useSesion.js';
import styles from './Inbox.module.css';

const MENSAJES_POR_PAGINA = 10;
const RUTA_INGRESO = '/ingresar?volver=%2Fmensajes';

function TituloDeLaPestana() {
  useTituloDocumento('Mensajes');
  return null;
}

// La página pedida, de ?pagina=. Un valor que no es un entero desde 1 cuenta como la primera
function paginaDeLaUrl(params) {
  const pagina = Number(params.get('pagina'));
  return Number.isInteger(pagina) && pagina >= 1 ? pagina : 1;
}

function textoSinLeer(cantidad) {
  return cantidad === 0
    ? 'No tenés mensajes sin leer'
    : `${cantidadDe(cantidad, 'mensaje')} sin leer`;
}

function Cargando() {
  return <Skeleton cargando etiqueta="Cargando tus mensajes…" forma="lista" cantidad={4} />;
}

/**
 * Bandeja de mensajes de la persona que colabora (N-206, D29), en /mensajes. Cada mensaje se abre en el lugar
 * (MessageItem) y, al abrir uno sin leer, se marca leído con useMarcarLeido; la lista y el contador de «sin leer»
 * se vuelven a pedir juntos (U6). No ofrece «Marcar como no leído»: el backend de hoy no lo acepta (N-207).
 *
 * Todos los datos salen de los hooks de src/api. Dibuja: cargando, con datos, vacío, error de red o del servidor
 * (con «Reintentar»), 403, 404, sesión vencida y sin sesión. No maneja la sesión (X-09): lee `usuario` de
 * useSesion() y, sin él, dice que hay que ingresar; la redirección es de RutaPrivada. El contador de la barra de
 * navegación es aparte: acá solo está el de la bandeja.
 *
 * No recibe props. Escribe los niveles que tiene en la app (el <h1> «Mensajes», y los mensajes y los estados un nivel
 * más abajo) y, dentro de una muestra de /catalogo, <Encabezado> y useNivelDeTitulo los bajan solos; useEnMuestra
 * apaga el título de la pestaña (src/catalogo/enMuestra.js).
 */
export default function Inbox() {
  const { usuario, cargando: cargandoSesion } = useSesion();
  const colaboradoraId = usuario?.colaboradoraId ?? null;
  const [params] = useSearchParams();
  const { pathname, search } = useLocation();
  const pagina = paginaDeLaUrl(params);
  const tituloRef = useRef(null);
  const enMuestra = useEnMuestra();
  const nivelHijo = useNivelDeTitulo(2);

  const lista = useMensajes({ pagina, limite: MENSAJES_POR_PAGINA });
  const noLeidos = useMensajesNoLeidos();
  const marcar = useMarcarLeido();
  const [falloAlMarcar, setFalloAlMarcar] = useState(null);

  function marcarLeido(mensajeId) {
    marcar.mutate(
      { mensajeId },
      {
        onSuccess: () => setFalloAlMarcar(null),
        onError: (error) => setFalloAlMarcar({ mensajeId, frase: error.frase }),
      }
    );
  }

  function abrir(mensaje) {
    if (!mensaje.leido) marcarLeido(mensaje.id);
  }

  // La lista y el contador se piden juntos: después de reintentar no queda uno con el dato de antes
  function reintentar() {
    lista.refetch();
    noLeidos.refetch();
  }

  function errorDeCarga(error) {
    const inicio = inicioDe(usuario.rol);
    if (error?.status === 401) {
      return (
        <ErrorPage
          tipo="sesion-vencida"
          rutaIngreso={RUTA_INGRESO}
          rutaInicio={inicio}
          nivelTitulo={nivelHijo}
          enfocar={false}
        />
      );
    }
    if (error?.status === 403) {
      return (
        <ErrorPage
          titulo="No tenés permiso para ver esta bandeja"
          descripcion="Los mensajes son personales y solo los puede ver quien los recibió. Ingresá con tu cuenta o volvé al inicio."
          acciones={[
            { texto: 'Ir al inicio', href: inicio },
            { texto: 'Ingresar con otra cuenta', href: RUTA_INGRESO },
          ]}
          nivelTitulo={nivelHijo}
          enfocar={false}
        />
      );
    }
    if (error?.status === 404) {
      return (
        <ErrorPage
          titulo="No encontramos tu bandeja"
          descripcion="No encontramos una cuenta para colaborar asociada a tu sesión. Volvé al inicio o ingresá de nuevo."
          acciones={[
            { texto: 'Ir al inicio', href: inicio },
            { texto: 'Ingresar de nuevo', href: RUTA_INGRESO },
          ]}
          nivelTitulo={nivelHijo}
          enfocar={false}
        />
      );
    }
    return (
      <Banner
        titulo="No pudimos cargar tus mensajes"
        onReintentar={reintentar}
        reintentando={lista.isFetching}
      >
        <p>{error?.frase}</p>
      </Banner>
    );
  }

  function contenido() {
    if (cargandoSesion) return <Cargando />;

    if (!usuario) {
      return (
        <ErrorPage
          titulo="Ingresá para ver tus mensajes"
          descripcion="Los mensajes son personales: los ves después de ingresar con tu cuenta."
          acciones={[
            { texto: 'Ingresar', href: RUTA_INGRESO },
            { texto: 'Ir al inicio', href: '/' },
          ]}
          nivelTitulo={nivelHijo}
          enfocar={false}
        />
      );
    }

    // Un colectivo o la administración: no tienen bandeja, así que ni se pide
    if (!colaboradoraId) {
      return (
        <ErrorPage
          titulo="Tu cuenta no tiene bandeja de mensajes"
          descripcion="Los mensajes internos llegan a las personas que colaboran en proyectos."
          acciones={[{ texto: 'Ir al inicio', href: inicioDe(usuario.rol) }]}
          nivelTitulo={nivelHijo}
          enfocar={false}
        />
      );
    }

    if (lista.isPending) return <Cargando />;

    if (!lista.data) return errorDeCarga(lista.error);

    const { resultados, total, totalPaginas } = lista.data;

    // Más allá de la última página se muestra la última, nunca una lista vacía (lineamientos 4). Se mira la
    // página de los datos y no la de la URL: mientras llega la nueva, los datos son los de la anterior
    if (total > 0 && lista.data.pagina > totalPaginas) {
      return <Navigate to={enlaceAPagina(pathname, search, totalPaginas)} replace />;
    }

    if (total === 0) {
      return (
        <EmptyState
          titulo="Todavía no recibiste mensajes"
          descripcion="Cuando un colectivo te escriba, el mensaje va a aparecer acá."
          nivel={nivelHijo}
        >
          <Button as={Link} to="/proyectos" variante="principal">
            Explorar proyectos
          </Button>
        </EmptyState>
      );
    }

    const desde = (lista.data.pagina - 1) * lista.data.limite + 1;
    const hasta = desde + resultados.length - 1;

    return (
      <>
        {lista.isError ? (
          <Banner
            titulo="No pudimos actualizar tus mensajes"
            onReintentar={reintentar}
            reintentando={lista.isFetching}
          >
            <p>{lista.error.frase}</p>
          </Banner>
        ) : null}
        {falloAlMarcar ? (
          <Banner
            titulo="No pudimos marcar el mensaje como leído"
            onReintentar={() => marcarLeido(falloAlMarcar.mensajeId)}
            textoReintentar="Volver a marcar como leído"
            reintentando={marcar.isPending}
            textoReintentando="Marcando como leído…"
          >
            <p>{falloAlMarcar.frase}</p>
          </Banner>
        ) : null}
        <div className={styles.resumen}>
          <p className={styles.tramo}>{textoTramo({ desde, hasta, total }, 'mensaje')}</p>
          {noLeidos.data === undefined ? null : (
            <p className={styles.sinLeer} role="status">
              {textoSinLeer(noLeidos.data)}
            </p>
          )}
        </div>
        <ul className={styles.lista} aria-label="Mensajes recibidos">
          {resultados.map((mensaje) => (
            <MessageItem
              key={mensaje.id}
              mensaje={mensaje}
              nivelTitulo={nivelHijo}
              onAbrir={abrir}
            />
          ))}
        </ul>
        <Pagination total={totalPaginas} actual={lista.data.pagina} tituloRef={tituloRef} />
      </>
    );
  }

  return (
    <div className={styles.pagina}>
      {enMuestra ? null : <TituloDeLaPestana />}
      <Encabezado nivel={1} ref={tituloRef} tabIndex={-1} className={styles.titulo}>
        Mensajes
      </Encabezado>
      <p className={styles.intro}>
        Acá ves los mensajes que te mandaron los colectivos. Al abrir uno, queda como leído.
      </p>
      {contenido()}
    </div>
  );
}
