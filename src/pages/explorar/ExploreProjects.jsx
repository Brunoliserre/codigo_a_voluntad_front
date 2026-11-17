import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { useHabilidades, useProvincias } from '../../api/catalogos.js';
import { useColaboradora } from '../../api/colaboradoras.js';
import { useProyectos } from '../../api/proyectos.js';
import Encabezado from '../../catalogo/Encabezado.jsx';
import { useNivelDeTitulo } from '../../catalogo/enMuestra.js';
import Banner from '../../components/Banner/Banner.jsx';
import Button from '../../components/Button/Button.jsx';
import Checkbox from '../../components/Checkbox/Checkbox.jsx';
import EmptyState from '../../components/EmptyState/EmptyState.jsx';
import Field from '../../components/Field/Field.jsx';
import { Ayuda } from '../../components/Field/PartesCampo.jsx';
import FilterBar from '../../components/FilterChip/FilterBar.jsx';
import FilterChip from '../../components/FilterChip/FilterChip.jsx';
import Icon from '../../components/Icon/Icon.jsx';
import MapaProyectos from '../../components/MapaProyectos/MapaProyectos.jsx';
import Pagination from '../../components/Pagination/Pagination.jsx';
import { tramoDe } from '../../components/Pagination/paginas.js';
import usePaginaEnRango from '../../components/Pagination/usePaginaEnRango.js';
import ProjectCard, { ListaDeProyectos } from '../../components/ProjectCard/ProjectCard.jsx';
import Select from '../../components/Select/Select.jsx';
import Skeleton from '../../components/Skeleton/Skeleton.jsx';
import useEscritorio from '../../layout/useEscritorio.js';
import useReservaDeFiltros from '../../layout/useReservaDeFiltros.js';
import { EstadoProyecto, ORDENES, opciones, Rol } from '../../lib/enums.js';
import { FRASES } from '../../lib/errores.js';
import { cantidadDe, textoTramo } from '../../lib/formato.js';
import useSesion from '../../sesion/useSesion.js';
import ErrorDePantalla from '../errores/ErrorDePantalla.jsx';
import TituloDePestana from '../errores/TituloDePestana.jsx';
import { tipoDeError } from '../errores/tipoDeError.js';
import {
  MAX_BUSQUEDA,
  P,
  VISTAS,
  conCambios,
  conVista,
  depurarFiltros,
  esperaElCatalogo,
  filtrosParaLaApi,
  hayFiltros,
  leerFiltros,
  rutaDeLaProvincia,
  sinFiltros,
} from './filtrosDeExplorar.js';
import styles from './ExploreProjects.module.css';

/** Espera después de la última tecla antes de buscar: no se pide un listado por cada letra. */
export const ESPERA_BUSQUEDA_MS = 400;

const TITULO = 'Explorar proyectos';

const opcionesDeEstado = opciones(EstadoProyecto);

/** El contador en la vista Mapa: «Proyectos en 3 provincias». Vacío mientras no se sabe. */
function textoDelMapa(provincias) {
  if (provincias === null) return '';
  if (provincias === 0) return 'Ninguna provincia tiene proyectos';
  return `Proyectos en ${cantidadDe(provincias, 'provincia')}`;
}
const opcionesDeOrden = opciones(ORDENES);

/**
 * Explorar proyectos (N-202): catálogo con filtros (lineamientos 2). Buscador, chips de filtro (desplegable en
 * escritorio y hoja inferior en el celular), orden, contador de tramo y paginador.
 *
 * - Todo vive en la URL (filtrosDeExplorar.js): recargar o compartir la dirección conserva filtros, orden y página.
 * - Los filtros se aplican solos, sin «Aplicar» (decisión 7). La búsqueda, al dejar de escribir o con Enter. Cada
 *   chip agrega una entrada al historial («atrás» deshace el filtro); escribir la reemplaza.
 * - Cambiar un filtro o el orden vuelve a la página 1. Una página más allá de la última muestra la última y corrige
 *   la URL con `replace` (lineamientos 4): leerPagina, tramoDe y usePaginaEnRango, comunes a las pantallas paginadas.
 * - Las habilidades de la URL se depuran contra el catálogo (depurarFiltros): un código desconocido no cuenta como
 *   filtro ni se manda. Si la URL trae habilidades, la lista espera a que llegue el catálogo.
 * - «Limpiar filtros» (el del contador y el del vacío) desaparece al usarlo: el foco pasa al <h2> «Proyectos».
 * - «Marcar mis habilidades (N)» (pedido de Nico, segunda iteración): solo para la persona colaboradora con sesión,
 *   dentro del panel del chip «Habilidades», arriba de las opciones (el `atajo` de FilterChip). Marca exactamente las
 *   habilidades de su perfil (useColaboradora, el mismo pedido que Mi perfil) y se aplica como cualquier elección:
 *   queda en ?habilidades=, en la lista y en el mapa. Con todas marcadas dice «Quitar mis habilidades (N)». Usarlo se
 *   anuncia en la región viva del panel («Marcadas tus 3 habilidades»). La API
 *   trae los proyectos que piden AL MENOS UNA de las habilidades elegidas, y la ayuda del chip lo dice. Sin
 *   habilidades cargadas, en lugar del botón va un aviso con el enlace a Mi perfil; mientras llega el perfil, una
 *   línea de espera de la misma altura; si el perfil no llega, no hay atajo (el resto del filtro sigue igual).
 * - Los datos salen solo de los hooks de src/api (N-200): useProyectos, useHabilidades, useProvincias y, con sesión
 *   de colaboradora, useColaboradora.
 * - Los errores van con ErrorDePantalla: 401, 403 y 404 reemplazan la pantalla (la página de error trae su <h1> y
 *   su título de pestaña); la red caída o un 5xx van en un aviso dentro de la lista y el resto sigue a la vista.
 * - «Reintentar» no se desmonta mientras reintenta: sin datos previos, TanStack Query pasa la consulta a `pending`
 *   y la lista dibujaría el esqueleto, y el foco del botón caería en <body>. El aviso sigue (con «Reintentando…»)
 *   hasta que la consulta vuelve a fallar o trae datos; al traerlos, si el foco se perdió, va al <h2> «Proyectos».
 * - Si el reintento vuelve a fallar, el aviso (role="alert") es el mismo nodo con el mismo texto y no se vuelve a
 *   anunciar: cada falla repetida se dice en una región aria-live aparte, siempre montada, con un nodo nuevo por
 *   falla (`key`). El foco queda en «Reintentar».
 * - Vista Mapa o Lista (N-403, decisiones 65 y 74): sin `?vista` en la URL, Explorar abre en la Lista en el celular y
 *   en el Mapa desde 48em (vistaPorDefecto, con el mismo useEscritorio que MapaProyectos). El grupo «Forma de ver
 *   los resultados» (dos botones con aria-pressed, como en la maqueta; «Mapa» primero, a la izquierda) escribe
 *   siempre la vista elegida (`?vista=lista` o `?vista=mapa`) junto con los filtros (U9), con su entrada en el
 *   historial. Si el ancho cambia con la página abierta y la URL no trae `vista`, la vista sigue al ancho: es un
 *   pedido más (el de la otra vista) y el foco solo se mueve si estaba en algo que se desmontó. El
 *   mapa (MapaProyectos) dibuja la cantidad por provincia con los mismos filtros y su lista equivalente; cada
 *   provincia lleva a esta misma pantalla en la vista Lista (`vista=lista`), filtrada por esa provincia. En el mapa
 *   no se ven el orden, el contador de tramo ni el paginador, que son de la lista (`?pagina` queda en la URL y vale
 *   al volver a la lista). Leaflet se pide aparte (React.lazy) al dibujarse el mapa. En el mapa el
 *   contador (role="status") dice en cuántas provincias hay proyectos («Proyectos en N provincias»). El pedido de
 *   /proyectos de la pantalla sigue en el mapa, pero solo por el total (`limite=1`): es el que hace que un 401, 403
 *   o 404 reemplace la pantalla.
 * - En /catalogo va dentro de <MuestraDePantalla>: los encabezados se escriben con el nivel de la app (Encabezado y
 *   useNivelDeTitulo bajan dos niveles en la muestra); TituloDePestana y las páginas de error ya no tocan la
 *   pestaña ni el foco ahí.
 * - Buscador y filtros flotantes (pedido de Nico, paso 4): desde 48em la franja del buscador y los chips queda pegada
 *   debajo de la cabecera mientras se desplazan los resultados. En el celular los chips se parten en dos o tres
 *   líneas (decisión 66) y la franja entera pasaría de un tercio de la pantalla: ahí flota solo el formulario de
 *   búsqueda y los chips quedan en el flujo. Por eso los chips van fuera del <form role="search">, en su grupo
 *   «Filtros» (FilterBar), y la franja que los junta es un <div> sin rol que en el celular no dibuja caja
 *   (display: contents): así el formulario se pega respecto de toda la pantalla. El aviso de opciones que no
 *   cargaron va fuera de la franja: no flota. Con alto chico o texto grande nada flota (ExploreProjects.module.css).
 *   El alto de lo que flota lo publica useReservaDeFiltros en --reserva-filtros, en la pantalla: lo usan el
 *   scroll-margin-top de lo que sigue (el foco no queda debajo) y el `top` del mapa.
 */
export default function ExploreProjects() {
  const nivelDeVacio = useNivelDeTitulo(3);
  // ProjectCard acepta del 2 al 4: en la app es 3; en la muestra, el 5 que tocaría queda en 4
  const nivelDeTarjeta = Math.min(useNivelDeTitulo(3), 4);
  const busqueda = useSearchParams();
  const [parametros, setParametros] = busqueda;
  // useId: en /catalogo hay varias pantallas en la misma página
  const idTituloLista = `explorar-${useId()}-proyectos`;
  const idAyudaBusqueda = `explorar-${useId()}-ayuda`;
  const tituloLista = useRef(null);
  const [pantalla, setPantalla] = useState(null);
  const [franja, setFranja] = useState(null);
  const [buscador, setBuscador] = useState(null);
  useReservaDeFiltros(pantalla, buscador, franja);
  const escritorio = useEscritorio();
  const filtrosDeLaUrl = leerFiltros(parametros, { escritorio });
  const { pathname } = useLocation();
  const enMapa = filtrosDeLaUrl.vista === VISTAS.MAPA;
  const destinoDeLaProvincia = useCallback(
    (provinciaId) => rutaDeLaProvincia(pathname, parametros, provinciaId),
    [pathname, parametros]
  );
  const { usuario } = useSesion();
  const idDeColaboradora =
    usuario?.rol === Rol.COLABORADORA ? (usuario.colaboradoraId ?? null) : null;
  // Sin id (sin sesión, otro rol) queda deshabilitado: no sale a la red
  const perfil = useColaboradora(idDeColaboradora);

  const habilidades = useHabilidades();
  const provincias = useProvincias();
  const codigosConocidos = habilidades.data?.map((h) => h.codigo);
  // Lo que filtra de verdad: sin los códigos de habilidad que no están en el catálogo
  const filtros = depurarFiltros(filtrosDeLaUrl, codigosConocidos);
  // Sin `enabled: true` explícito: en /catalogo la caché de la muestra lo deja en false para no salir a la red
  const filtrosDeLaApi = filtrosParaLaApi(filtrosDeLaUrl, codigosConocidos);
  const esperando = esperaElCatalogo(filtrosDeLaUrl, habilidades);
  // En el mapa se pide solo el total (filtrosParaLaApi: `limite: 1`). Al cambiar de vista, el sobre de la otra no
  // sirve de placeholder: la lista mostraría una sola tarjeta y «Mostrando 1 a 1 de N» hasta que llegue la página.
  const proyectos = useProyectos(filtrosDeLaApi, {
    placeholderData: (previo) => (previo?.limite === filtrosDeLaApi.limite ? previo : undefined),
    ...(esperando ? { enabled: false } : {}),
  });

  const sobre = proyectos.data;
  const error = proyectos.error;
  // 401, 403 y 404 reemplazan la pantalla; el resto (red, 5xx) va en un aviso dentro de la lista
  const reemplazaLaPantalla = proyectos.isError && tipoDeError(error) !== 'red';

  // Una página más allá de la última: se muestra la última y la URL se corrige sin sumar al historial. Mientras
  // tanto (y mientras se ve el placeholder de otra página) `corrigiendo`: se sigue cargando.
  // En el mapa el pedido va sin página (el sobre dice `pagina: 1`): nunca corrige un ?pagina= que no es la 1
  const { corrigiendo } = usePaginaEnRango(proyectos, busqueda);

  // ---------- Reintentar sin perder el foco ----------
  // El error que se está reintentando, atado a la consulta: si cambian los filtros, ya no corresponde.
  const claveDeLaConsulta = JSON.stringify(filtrosDeLaApi);
  const [reintento, setReintento] = useState(null);
  const errorReintentado =
    reintento?.clave === claveDeLaConsulta && !proyectos.isSuccess ? reintento.error : null;
  const errorDeLaLista = proyectos.isError ? error : errorReintentado;
  function reintentar() {
    setReintento({ clave: claveDeLaConsulta, error, fallas: proyectos.errorUpdateCount });
    proyectos.refetch();
  }
  // El reintento volvió a fallar: TanStack Query suma una falla (`errorUpdateCount`) después de la del momento de
  // reintentar. Se anuncia aparte, con la cuenta como `key`: un nodo nuevo por falla, aunque el texto sea el mismo.
  const fallaDelReintento =
    reintento?.clave === claveDeLaConsulta &&
    proyectos.isError &&
    proyectos.errorUpdateCount > reintento.fallas
      ? proyectos.errorUpdateCount
      : null;
  // Llegó la lista: el reintento termina (estado derivado, como `qVisto`) y se cuenta para mover el foco
  const [recuperaciones, setRecuperaciones] = useState(0);
  if (reintento && proyectos.isSuccess) {
    setReintento(null);
    setRecuperaciones((n) => n + 1);
  }
  // Antes de pintar: el aviso ya se desmontó y, si el foco quedó en <body>, pasa al título de la lista
  useLayoutEffect(() => {
    if (recuperaciones === 0) return;
    const activo = document.activeElement;
    if (!activo || activo === document.body) tituloLista.current?.focus();
  }, [recuperaciones]);

  // ---------- Búsqueda: el texto del campo sigue a la URL (atrás, «Limpiar filtros») ----------
  const [texto, setTexto] = useState(filtros.q);
  const [qVisto, setQVisto] = useState(filtros.q);
  if (filtros.q !== qVisto) {
    setQVisto(filtros.q);
    setTexto(filtros.q);
  }
  const espera = useRef(null);
  useEffect(() => () => clearTimeout(espera.current), []);
  // Si `q` cambió por navegación («atrás», un enlace), la búsqueda pendiente ya no corresponde: si se aplicara,
  // reemplazaría la entrada a la que se volvió.
  useEffect(() => clearTimeout(espera.current), [filtros.q]);

  function aplicarBusqueda(valor) {
    clearTimeout(espera.current);
    setParametros(
      (actuales) => conCambios(actuales, { [P.Q]: valor.trim() === '' ? null : valor }),
      {
        replace: true,
      }
    );
  }

  function alEscribir(evento) {
    const valor = evento.target.value;
    setTexto(valor);
    clearTimeout(espera.current);
    espera.current = setTimeout(() => aplicarBusqueda(valor), ESPERA_BUSQUEDA_MS);
  }

  function alBuscar(evento) {
    evento.preventDefault();
    aplicarBusqueda(texto);
  }

  // ---------- Filtros ----------
  const cambiar = (cambios) => setParametros((actuales) => conCambios(actuales, cambios));
  function limpiarFiltros() {
    clearTimeout(espera.current);
    setParametros((actuales) => sinFiltros(actuales));
  }
  // El botón que se usó desaparece (ya no hay filtros): el foco va al título de la lista, que no se desmonta.
  // El «Limpiar filtros» de la fila de chips no lo usa: FilterBar le da el foco al primer chip.
  function limpiarYVolverALaLista() {
    limpiarFiltros();
    tituloLista.current?.focus();
  }
  const conFiltros = hayFiltros(filtros);
  // En el mapa cada provincia cuenta la suya: la provincia del filtro no deja nada afuera
  const conFiltrosEnElMapa = hayFiltros({ ...filtros, provincia: null });
  // Cambiar de vista suma una entrada al historial («atrás» vuelve a la otra) y deja el foco en el botón. Tocar la que
  // ya se ve no suma nada; si la URL no la decía (era la del ancho), la escribe sin sumar al historial: elegir una
  // vista la deja siempre explícita (decisión 74)
  const cambiarVista = (vista) => {
    if ((vista === VISTAS.MAPA) === enMapa) {
      if (parametros.get(P.VISTA) !== vista) {
        // Sin mover la página: a la vista no cambia nada
        setParametros((actuales) => conVista(actuales, vista), {
          replace: true,
          preventScrollReset: true,
        });
      }
      return;
    }
    setParametros((actuales) => conVista(actuales, vista));
  };
  // Al cambiar de vista puede desmontarse el control que tenía el foco: una provincia del mapa o de su lista, «Ver la
  // lista de proyectos» o, si la vista cambió con el ancho (sin `vista` en la URL), una tarjeta, el orden o el
  // paginador. El pathname no cambia, así que el Layout no lo mueve: si el foco estaba en algo y quedó en <body>, va
  // al título de la lista, como al recuperarse de un error. Si no estaba en nada (se giró el teléfono leyendo), no se
  // toca: moverlo desplazaría la página. Lo enfocado se anota al dibujar, antes de que el cambio desmonte nada
  // (estado derivado, como `qVisto`).
  const [cambioDeVista, setCambioDeVista] = useState({ enMapa, foco: null });
  if (cambioDeVista.enMapa !== enMapa) {
    setCambioDeVista({ enMapa, foco: document.activeElement });
  }
  useLayoutEffect(() => {
    const { foco } = cambioDeVista;
    if (!foco || foco === document.body) return;
    const activo = document.activeElement;
    if (!activo || activo === document.body) tituloLista.current?.focus();
  }, [cambioDeVista]);
  // Vista Mapa: cuántas provincias tienen proyectos (MapaProyectos avisa; null mientras carga y al desmontarse). El
  // contador lo anuncia al pasar al mapa y al cambiar un filtro. No se suman proyectos: los de alcance nacional
  // cuentan en todas.
  const [provinciasConProyectos, setProvinciasConProyectos] = useState(null);
  const textoLimpiar = filtros.q.trim() ? 'Limpiar búsqueda y filtros' : 'Limpiar filtros';

  // La página de error pone su <h1> y su título de pestaña: acá no se pone el de Explorar, que lo taparía
  if (reemplazaLaPantalla) return <ErrorDePantalla error={error} />;

  const opcionesDeHabilidades = habilidades.data?.map((h) => ({
    valor: h.codigo,
    rotulo: h.titulo,
  }));
  const opcionesDeProvincia = provincias.data?.map((p) => ({ valor: p.id, rotulo: p.nombre }));
  const fallaronLasOpciones = habilidades.isError || provincias.isError;
  // El atajo «Marcar mis habilidades»: solo para la colaboradora con sesión y si su perfil no falló
  const atajoDeHabilidades =
    idDeColaboradora && !perfil.isError
      ? {
          valores: perfil.data?.habilidades.map((h) => h.codigo) ?? [],
          cargando: perfil.isPending,
          textoCargando: 'Buscando las habilidades de tu perfil…',
          textoMarcar: 'Marcar mis habilidades',
          textoQuitar: 'Quitar mis habilidades',
          anuncioMarcar: (n) =>
            n === 1 ? 'Marcada tu habilidad' : `Marcadas tus ${n} habilidades`,
          anuncioQuitar: (n) =>
            n === 1 ? 'Quitada tu habilidad' : `Quitadas tus ${n} habilidades`,
          sinValores: (
            <p className={styles.sinHabilidades}>
              Todavía no cargaste habilidades en tu perfil.{' '}
              <Link to="/perfil" className={styles.enlaceAlPerfil}>
                Cargalas en Mi perfil
              </Link>
            </p>
          ),
        }
      : undefined;

  const tramo = tramoDe(sobre);
  const cargando = proyectos.isPending || corrigiendo;
  const actualizando = proyectos.isPlaceholderData;

  return (
    <div ref={setPantalla} className={styles.pantalla}>
      <TituloDePestana titulo={TITULO} />
      <div className={styles.cabeza}>
        <Encabezado nivel={1} className={styles.titulo}>
          {TITULO}
        </Encabezado>
        <p className={styles.bajada}>
          Proyectos de colectivos que necesitan una mano con su software. No hace falta una cuenta
          para mirarlos.
        </p>
      </div>

      <div ref={setFranja} className={styles.filtros}>
        <form
          ref={setBuscador}
          role="search"
          aria-label="Buscar proyectos"
          className={styles.formulario}
          onSubmit={alBuscar}
        >
          <Field
            className={styles.buscador}
            type="search"
            etiqueta="Buscar proyectos"
            aria-describedby={idAyudaBusqueda}
            name={P.Q}
            value={texto}
            onChange={alEscribir}
            maxLength={MAX_BUSQUEDA}
            autoComplete="off"
            enterKeyHint="search"
          />
        </form>

        {/* La ayuda va fuera del formulario: en el celular flota solo el campo y la ayuda se va con el
            desplazamiento (ya se leyó; el lector la sigue anunciando por aria-describedby). */}
        <Ayuda id={idAyudaBusqueda} className={styles.ayudaBusqueda}>
          Se busca en el título y la descripción de cada proyecto.
        </Ayuda>

        <div className={styles.chips}>
          <FilterBar
            className={styles.filaDeChips}
            hayFiltrosActivos={conFiltros}
            onLimpiarFiltros={limpiarFiltros}
            textoLimpiar={textoLimpiar}
            limpiarEnCelular={false}
          >
            {opcionesDeHabilidades && (
              <FilterChip
                etiqueta="Habilidades"
                leyenda="Habilidades que busca el proyecto"
                opciones={opcionesDeHabilidades}
                valores={filtros.habilidades}
                onAplicar={(valores) => cambiar({ [P.HABILIDADES]: valores })}
                ayuda="Muestra los proyectos que piden al menos una de las habilidades elegidas."
                atajo={atajoDeHabilidades}
              />
            )}
            <FilterChip
              etiqueta="Estado"
              leyenda="Estado del proyecto"
              multiple={false}
              opciones={opcionesDeEstado}
              valores={filtros.estado ? [filtros.estado] : []}
              onAplicar={(valores) => cambiar({ [P.ESTADO]: valores[0] ?? null })}
            />
            {opcionesDeProvincia && (
              <FilterChip
                etiqueta="Provincia"
                leyenda="Provincia donde trabaja el colectivo"
                multiple={false}
                opciones={opcionesDeProvincia}
                valores={filtros.provincia ? [filtros.provincia] : []}
                onAplicar={(valores) => cambiar({ [P.PROVINCIA]: valores[0] ?? null })}
                ayuda="Incluye los proyectos de colectivos que trabajan en todo el país."
              />
            )}
            <Checkbox
              className={styles.casilla}
              etiqueta="Solo los que reciben postulaciones"
              name={P.ACEPTA}
              checked={filtros.aceptaPostulaciones}
              onChange={(evento) => cambiar({ [P.ACEPTA]: evento.target.checked })}
            />
          </FilterBar>
        </div>
      </div>

      {fallaronLasOpciones && (
        <Banner
          tipo="aviso"
          titulo="No pudimos cargar todas las opciones de los filtros"
          onReintentar={() => {
            if (habilidades.isError) habilidades.refetch();
            if (provincias.isError) provincias.refetch();
          }}
          reintentando={habilidades.isFetching || provincias.isFetching}
        >
          <p>
            Podés seguir buscando por texto y por estado. Para filtrar por habilidades o por
            provincia, volvé a intentar.
          </p>
        </Banner>
      )}

      <section
        aria-labelledby={idTituloLista}
        className={styles.resultados}
        aria-busy={actualizando ? 'true' : undefined}
      >
        <div className={styles.resultadosCabeza}>
          <div className={styles.resultadosTitulo}>
            <Encabezado
              nivel={2}
              id={idTituloLista}
              ref={tituloLista}
              tabIndex={-1}
              className={styles.subtitulo}
            >
              Proyectos
            </Encabezado>
            <p role="status" className={styles.contador}>
              {enMapa
                ? textoDelMapa(provinciasConProyectos)
                : tramo && !cargando
                  ? textoTramo(tramo, 'proyecto')
                  : ''}
            </p>
            {conFiltros && (
              <Button
                variante="sutil"
                tamano="chico"
                className={styles.limpiarCelular}
                onClick={limpiarYVolverALaLista}
              >
                {textoLimpiar}
              </Button>
            )}
          </div>
          <div className={styles.controles}>
            <div
              className={styles.selectorVista}
              role="group"
              aria-label="Forma de ver los resultados"
            >
              <button
                type="button"
                className={styles.botonVista}
                aria-pressed={enMapa}
                onClick={() => cambiarVista(VISTAS.MAPA)}
              >
                <Icon nombre="mapa" />
                Mapa
              </button>
              <button
                type="button"
                className={styles.botonVista}
                aria-pressed={!enMapa}
                onClick={() => cambiarVista(VISTAS.LISTA)}
              >
                <Icon nombre="lista" />
                Lista
              </button>
            </div>
            {!enMapa && (
              <Select
                className={styles.orden}
                etiqueta="Ordenar por"
                name={P.ORDEN}
                opciones={opcionesDeOrden}
                value={filtros.orden}
                onChange={(evento) =>
                  cambiar({
                    [P.ORDEN]:
                      evento.target.value === ORDENES.RECIENTES ? null : evento.target.value,
                  })
                }
              />
            )}
          </div>
        </div>

        <p
          className="visually-hidden"
          aria-live="polite"
          aria-atomic="true"
          data-testid="falla-repetida"
        >
          {fallaDelReintento !== null && (
            <span key={fallaDelReintento}>
              Seguimos sin poder cargar los proyectos. {error?.frase ?? FRASES.INESPERADO}
            </span>
          )}
        </p>
        {enMapa ? (
          <MapaProyectos
            filtros={filtrosDeLaApi}
            provinciaElegida={filtros.provincia}
            destinoDe={destinoDeLaProvincia}
            conFiltros={conFiltrosEnElMapa}
            onLimpiarFiltros={limpiarYVolverALaLista}
            textoLimpiar={textoLimpiar}
            onVerLista={() => cambiarVista(VISTAS.LISTA)}
            onResumen={setProvinciasConProyectos}
            habilitado={!esperando}
          />
        ) : errorDeLaLista ? (
          <ErrorDePantalla
            error={errorDeLaLista}
            onReintentar={reintentar}
            reintentando={proyectos.isFetching}
            red={{ variante: 'banner', recurso: 'los proyectos' }}
          />
        ) : (
          <Skeleton cargando={cargando} etiqueta="Cargando proyectos…" forma="lista" cantidad={4}>
            {sobre && (sobre.total === 0 || !sobre.resultados?.length) ? (
              conFiltros ? (
                <EmptyState
                  nivel={nivelDeVacio}
                  titulo="No hay proyectos con esta búsqueda y estos filtros"
                  descripcion="Probá con otras palabras o quitá algún filtro para ver más proyectos."
                >
                  <Button variante="principal" onClick={limpiarYVolverALaLista}>
                    {textoLimpiar}
                  </Button>
                </EmptyState>
              ) : (
                <EmptyState
                  nivel={nivelDeVacio}
                  titulo="Todavía no hay proyectos publicados"
                  descripcion="Los proyectos aparecen acá cuando un colectivo los publica."
                >
                  {!usuario && (
                    <Button as={Link} to="/registro/colectivo" variante="principal">
                      Sumar mi colectivo
                    </Button>
                  )}
                </EmptyState>
              )
            ) : (
              <>
                <ListaDeProyectos className={styles.lista}>
                  {sobre?.resultados.map((proyecto) => (
                    <li key={proyecto.id}>
                      <ProjectCard proyecto={proyecto} nivelTitulo={nivelDeTarjeta} />
                    </li>
                  ))}
                </ListaDeProyectos>
                <Pagination
                  total={sobre?.totalPaginas ?? 0}
                  actual={filtros.pagina}
                  idTitulo={idTituloLista}
                />
              </>
            )}
          </Skeleton>
        )}
      </section>
    </div>
  );
}
