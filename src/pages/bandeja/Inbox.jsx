import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { useMarcarLeido, useMensajes, useMensajesNoLeidos } from '../../api/mensajes.js';
import Encabezado from '../../catalogo/Encabezado.jsx';
import { useNivelDeTitulo } from '../../catalogo/enMuestra.js';
import Banner from '../../components/Banner/Banner.jsx';
import Button from '../../components/Button/Button.jsx';
import EmptyState from '../../components/EmptyState/EmptyState.jsx';
import ErrorPage from '../../components/ErrorPage/ErrorPage.jsx';
import MessageItem from '../../components/MessageItem/MessageItem.jsx';
import Pagination from '../../components/Pagination/Pagination.jsx';
import { leerPagina, tramoDe } from '../../components/Pagination/paginas.js';
import usePaginaEnRango from '../../components/Pagination/usePaginaEnRango.js';
import Skeleton from '../../components/Skeleton/Skeleton.jsx';
import { inicioDe } from '../../layout/destinos.js';
import { FRASES } from '../../lib/errores.js';
import { cantidadDe, textoTramo } from '../../lib/formato.js';
import useSesion from '../../sesion/useSesion.js';
import ErrorDePantalla from '../errores/ErrorDePantalla.jsx';
import TituloDePestana from '../errores/TituloDePestana.jsx';
import styles from './Inbox.module.css';

const MENSAJES_POR_PAGINA = 10;

/** El id del botón de la fila de un mensaje: sale del id del mensaje, así la pantalla le puede llevar el foco. */
const idDeFila = (mensajeId) => `mensaje-${mensajeId}-fila`;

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
 * (GET …/mensajes/no-leidos, X-11) se vuelven a pedir juntos (U6), y con ellos el contador de la navegación, que
 * usa la misma clave.
 *
 * «Marcar como no leído» (N-207, D29) va en cada mensaje leído y abierto: PATCH con `{ leido: false }`. Si sale bien,
 * MessageItem cierra el mensaje y lleva el foco a su fila (que ahora dice «Sin leer») y el contador de la bandeja,
 * que es role="status", anuncia la cantidad nueva: no hace falta un Toast, que diría lo mismo dos veces. Si falla, el
 * mensaje queda leído y abierto, el foco sigue en el botón y un Banner dice que no se pudo, con «Volver a marcar como
 * no leído».
 *
 * Todos los datos salen de los hooks de src/api. Dibuja: cargando, con datos, vacío, error de red o del servidor
 * (con «Reintentar»), 403, 404, sesión vencida y sin sesión. Los errores del pedido van por ErrorDePantalla, dentro
 * del cuerpo y debajo del <h1> «Mensajes» (que sigue a la vista y es el título de la pestaña); la página pedida y su
 * corrección, por leerPagina y usePaginaEnRango (src/components/Pagination).
 *
 * Reintentar desde ese Banner («Volver a marcar como no leído» o «… como leído») y que salga bien lo desmonta: el foco
 * va a la fila del mensaje (por su id, idDeFila) o, si ya no está en la lista, al <h1>. En el caso del no leído,
 * además el mensaje se cierra, como lo hace MessageItem. Si un PATCH falla y, al volver a pedir la lista, el mensaje
 * ya no está (un 404: lo borraron), su fila desaparece con el foco adentro: el foco va al <h1> y no se pierde en el
 * <body>.
 *
 * Marcar (leído o no leído) usa `mutateAsync`: el resultado de cada mensaje se maneja en su propia llamada (no en
 * callbacks de `mutate`, que solo corren para la última) y, mientras hay un PATCH en curso para un mensaje, abrirlo
 * otra vez o volver a tocar «Marcar como no leído» no manda otro. No maneja la sesión (X-09): lee `usuario` de
 * useSesion() y, sin él, dice que hay que ingresar; la redirección es de RutaPrivada. El contador de la barra de
 * navegación es aparte: acá solo está el de la bandeja.
 *
 * No recibe props. Escribe los niveles que tiene en la app (el <h1> «Mensajes», y los mensajes y los estados un nivel
 * más abajo) y, dentro de una muestra de /catalogo, <Encabezado> y useNivelDeTitulo los bajan solos; TituloDePestana
 * no toca la pestaña en una muestra (src/catalogo/enMuestra.js).
 */
export default function Inbox() {
  const { usuario, cargando: cargandoSesion } = useSesion();
  const colaboradoraId = usuario?.colaboradoraId ?? null;
  const busqueda = useSearchParams();
  const { pathname, search } = useLocation();
  // Ingresar vuelve a esta misma página de la bandeja, con su ?pagina= (sin sesión y la 404). La 403 de
  // ErrorDePantalla ya arma la misma ruta sola.
  const rutaIngreso = `/ingresar?volver=${encodeURIComponent(pathname + search)}`;
  const tituloRef = useRef(null);
  const nivelHijo = useNivelDeTitulo(2);

  // La lista también se vuelve a pedir al volver a la pestaña, como el contador (decisión 87): si no, el contador
  // anunciaría un mensaje nuevo que la lista todavía no muestra. Cada página de la lista vence por su cuenta: si se
  // pidió hace menos de 30 s, puede quedar un momento atrás del contador
  const lista = useMensajes(
    { pagina: leerPagina(busqueda[0]), limite: MENSAJES_POR_PAGINA },
    { refetchOnWindowFocus: true }
  );
  const { corrigiendo } = usePaginaEnRango(lista, busqueda);
  const noLeidos = useMensajesNoLeidos();
  const marcar = useMarcarLeido();
  // { mensajeId, leido, frase }: el último PATCH que falló, con lo que se quería dejar (leído o no leído)
  const [falloAlMarcar, setFalloAlMarcar] = useState(null);
  // Los mensajes con un PATCH en curso: abrir uno otra vez antes de que vuelva no manda otro
  const marcandoRef = useRef(new Set());
  // Cuántas veces se cerró cada mensaje desde afuera: cambia su key y MessageItem vuelve a montarse cerrado
  const [cierres, setCierres] = useState({});
  // { mensajeId, exito, vez }: a dónde llevar el foco después del próximo dibujo (ver más abajo)
  const [foco, setFoco] = useState(null);

  // Después de dibujar, con la lista ya vuelta a pedir (la mutación termina cuando se volvió a pedir):
  // - reintento que salió bien: a la fila del mensaje o, si ya no está, al <h1>;
  // - falla: solo si la fila desapareció con el foco adentro (quedó en el <body>), al <h1>. Si la fila sigue,
  //   el foco queda donde lo dejó MessageItem.
  useEffect(() => {
    if (!foco) return;
    const fila = document.getElementById(idDeFila(foco.mensajeId));
    if (foco.exito) (fila ?? tituloRef.current)?.focus();
    else if (!fila && (!document.activeElement || document.activeElement === document.body)) {
      tituloRef.current?.focus();
    }
  }, [foco]);
  const pedirFoco = (mensajeId, exito) =>
    setFoco((anterior) => ({ mensajeId, exito, vez: (anterior?.vez ?? 0) + 1 }));

  /** Devuelve true si se guardó y false si falló (o si ya había un PATCH en curso para ese mensaje). */
  async function marcarComo(mensajeId, leido) {
    if (marcandoRef.current.has(mensajeId)) return false;
    marcandoRef.current.add(mensajeId);
    try {
      await marcar.mutateAsync({ mensajeId, leido });
      // Solo se borra el aviso de este mensaje: el de otro que falló sigue a la vista
      setFalloAlMarcar((actual) => (actual?.mensajeId === mensajeId ? null : actual));
      return true;
    } catch (error) {
      setFalloAlMarcar({ mensajeId, leido, frase: error?.frase ?? FRASES.INESPERADO });
      pedirFoco(mensajeId, false);
      return false;
    } finally {
      marcandoRef.current.delete(mensajeId);
    }
  }

  function abrir(mensaje) {
    if (!mensaje.leido) marcarComo(mensaje.id, true);
  }

  // MessageItem cierra el mensaje y lleva el foco a su fila solo si esto devuelve true
  const marcarNoLeido = (mensaje) => marcarComo(mensaje.id, false);

  // Desde el Banner: si sale bien, el Banner se desmonta y el foco iría al <body>. Se lleva a la fila y, en el no
  // leído, se cierra el mensaje como lo hace MessageItem.
  async function reintentarMarcar({ mensajeId, leido }) {
    if (!(await marcarComo(mensajeId, leido))) return;
    if (!leido)
      setCierres((actuales) => ({ ...actuales, [mensajeId]: (actuales[mensajeId] ?? 0) + 1 }));
    pedirFoco(mensajeId, true);
  }

  // La lista y el contador se piden juntos: después de reintentar no queda uno con el dato de antes
  function reintentar() {
    lista.refetch();
    noLeidos.refetch();
  }

  // El error va en el cuerpo, debajo del <h1> «Mensajes»: título de nivel 2, el foco no se mueve y la pestaña sigue
  // diciendo «Mensajes». La red y el servidor van en un aviso con «Reintentar».
  function errorDeCarga(error) {
    const inicio = inicioDe(usuario.rol);
    return (
      <ErrorDePantalla
        error={error}
        recurso="tus mensajes"
        nivelTitulo={2}
        enfocar={false}
        tituloPestana={null}
        rutaInicio={inicio}
        onReintentar={reintentar}
        reintentando={lista.isFetching}
        sinPermiso={{
          titulo: 'No tenés permiso para ver esta bandeja',
          descripcion:
            'Los mensajes son personales y solo los puede ver quien los recibió. Ingresá con tu cuenta o volvé al inicio.',
        }}
        noExiste={{
          titulo: 'No encontramos tu bandeja',
          descripcion:
            'No encontramos una cuenta para colaborar asociada a tu sesión. Volvé al inicio o ingresá de nuevo.',
          acciones: [
            { texto: 'Ir al inicio', href: inicio },
            { texto: 'Ingresar de nuevo', href: rutaIngreso },
          ],
        }}
        red={{ variante: 'banner' }}
      />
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
            { texto: 'Ingresar', href: rutaIngreso },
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

    // Más allá de la última página se muestra la última, nunca una lista vacía (lineamientos 4): mientras
    // usePaginaEnRango corrige la URL y mientras se ve el placeholder de otra página, se sigue cargando
    if (corrigiendo) return <Cargando />;

    const { resultados, total, totalPaginas } = lista.data;
    const tramo = tramoDe(lista.data);

    // Sin mensajes, o con un sobre de esta página que no trae ninguno: el vacío, no una lista vacía con paginador
    if (total === 0 || resultados.length === 0) {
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
            titulo={`No pudimos marcar el mensaje como ${falloAlMarcar.leido ? 'leído' : 'no leído'}`}
            onReintentar={() => reintentarMarcar(falloAlMarcar)}
            textoReintentar={`Volver a marcar como ${falloAlMarcar.leido ? 'leído' : 'no leído'}`}
            reintentando={marcar.isPending}
            textoReintentando={`Marcando como ${falloAlMarcar.leido ? 'leído' : 'no leído'}…`}
          >
            <p>{falloAlMarcar.frase}</p>
          </Banner>
        ) : null}
        <div className={styles.resumen}>
          {tramo ? <p className={styles.tramo}>{textoTramo(tramo, 'mensaje')}</p> : null}
          {noLeidos.data === undefined ? null : (
            <p className={styles.sinLeer} role="status">
              {textoSinLeer(noLeidos.data)}
            </p>
          )}
        </div>
        <ul className={styles.lista} aria-label="Mensajes recibidos">
          {resultados.map((mensaje) => (
            <MessageItem
              key={`${mensaje.id}-${cierres[mensaje.id] ?? 0}`}
              idFila={idDeFila(mensaje.id)}
              mensaje={mensaje}
              nivelTitulo={nivelHijo}
              onAbrir={abrir}
              onMarcarNoLeido={marcarNoLeido}
            />
          ))}
        </ul>
        <Pagination total={totalPaginas} actual={lista.data.pagina} tituloRef={tituloRef} />
      </>
    );
  }

  return (
    <div className={styles.pagina}>
      <TituloDePestana titulo="Mensajes" />
      <Encabezado nivel={1} ref={tituloRef} tabIndex={-1} className={styles.titulo}>
        Mensajes
      </Encabezado>
      <p className={styles.intro}>
        Acá ves los mensajes que te mandaron los colectivos. Al abrir uno, queda como leído; si
        querés volver a él más tarde, lo podés marcar como no leído.
      </p>
      {contenido()}
    </div>
  );
}
