import { Component, lazy, Suspense, useEffect, useId, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useProvincias } from '../../api/catalogos.js';
import Encabezado from '../../catalogo/Encabezado.jsx';
import { useNivelDeTitulo } from '../../catalogo/enMuestra.js';
import { centroideDe } from '../../lib/centroides.js';
import { FRASES } from '../../lib/errores.js';
import { cantidadDe, numero, plural } from '../../lib/formato.js';
import Banner from '../Banner/Banner.jsx';
import Button from '../Button/Button.jsx';
import EmptyState from '../EmptyState/EmptyState.jsx';
import useEscritorio from '../../layout/useEscritorio.js';
import SkipLink from '../../layout/SkipLink.jsx';
import useSesion from '../../sesion/useSesion.js';
import Skeleton from '../Skeleton/Skeleton.jsx';
import { useCantidadesPorProvincia } from '../../api/proyectos.js';
import styles from './MapaProyectos.module.css';

/** Leaflet (JS y CSS) viaja en este import: se pide recién cuando la vista Mapa se dibuja. */
const cargarMapaDeLeaflet = () => import('./MapaLeaflet.jsx');

/**
 * Vista «Mapa» de Explorar (N-403, D24): un marcador por provincia con su cantidad de proyectos y, al lado, la LISTA
 * EQUIVALENTE, que es la vía accesible y la salida si el mapa no carga. El mapa no es la única forma de llegar a los
 * proyectos de una provincia: cada fila de la lista es un enlace a Explorar filtrado por esa provincia.
 *
 * - Las cantidades salen de la API (useCantidadesPorProvincia: el `total` de GET /proyectos?provincia=<id>&limite=1
 *   con los demás filtros), nunca del front. ?provincia= suma los proyectos de alcance nacional en todas las
 *   provincias: el texto lo dice y no se muestra una suma de las provincias.
 * - La provincia elegida en el filtro no limita el mapa (cada provincia cuenta la suya): se marca en la lista con
 *   texto y en el mapa con otra forma de marcador, no solo con color.
 * - Leaflet se carga con React.lazy (MapaLeaflet.jsx). Mientras carga, un esqueleto; si falla, un aviso y la lista.
 * - Orden: por debajo de 48em la lista equivalente va ANTES que el mapa, en el DOM y a la vista (el foco recorre lista y
 *   después mapa). Desde 48em el mapa va primero, con la lista al lado, y antes del mapa un enlace de salto («Ir a la
 *   lista de provincias», el SkipLink del Layout: se ve al enfocarlo) para no recorrer los marcadores con Tab.
 * - La lista (variante A del boceto de Nico, iteración 2) se ve como una tabla de dos columnas: el nombre a la izquierda
 *   (lo único subrayado) y la cantidad a la derecha, en cifras tabulares; «Proyectos» va una sola vez, en un encabezado
 *   solo visual. Es una LISTA DE ENLACES y no un <table>: cada fila es un único enlace, «‹Provincia›: N proyectos»
 *   (el «:» y la unidad, ocultos a la vista), estirado sobre toda la fila con ::after. Así hay una parada de Tab por
 *   provincia, el lector anuncia «lista, N elementos» y el nombre del enlace se entiende solo, sin repetir la cifra en
 *   otra celda. Una tabla con el enlace en la primera celda haría leer el número aparte (o dos veces, si el enlace
 *   también lo nombra) y sumaría navegación de tabla sin datos que cruzar.
 * - Primero las provincias con proyectos (en el orden de GET /provincias). Las que quedan en 0 van al final, en un
 *   <details> cerrado que dice cuántas son, con una lista con viñetas adentro (en una frase con comas se confundía con
 *   «Tierra del Fuego, Antártida e Islas del Atlántico Sur»).
 * - `onResumen` recibe cuántas provincias tienen proyectos (o null mientras carga, mientras se actualiza, si falla y al
 *   desmontarse): Explorar lo anuncia en su contador. Al volver al mapa, el contador no repite la cifra de antes.
 *   No es una suma de proyectos, porque los de alcance nacional cuentan en todas.
 * - Al cambiar un filtro, el mapa y la lista siguen montados con las cantidades anteriores (aria-busy="true") hasta
 *   que llegan las nuevas: no se pierden el zoom ni el paneo, ni el destino del enlace de salto.
 * - Al cruzar 48em los dos bloques cambian de orden en el DOM (React mueve uno) y el navegador le saca el foco al nodo
 *   movido. No hace falta devolverlo a mano: React guarda el elemento enfocado antes de tocar el DOM y, si después
 *   quedó sin foco, se lo devuelve en el mismo commit (react-dom, restoreSelection). Lo cubre un test.
 * - Estados: cargando (esqueleto), con datos, vacío (ninguna provincia tiene proyectos) y error (aviso con
 *   «Reintentar» y «Ver la lista de proyectos»). Los 401, 403 y 404 de /proyectos ya los atiende la lista de Explorar,
 *   que pide el mismo recurso.
 *
 * Props
 * - `filtros`            los de useProyectos (filtrosParaLaApi de Explorar). Se ignoran provincia, orden y página.
 * - `provinciaElegida`   el id de la provincia del filtro, o null.
 * - `destinoDe(id)`      la ruta (con su query) de Explorar filtrado por esa provincia, en la vista Lista.
 * - `conFiltros`         si hay filtros que dejan proyectos afuera (sin contar la provincia): elige el vacío. Si además
 *                        hay texto buscado (`filtros.q`), el vacío sugiere probar con otras palabras.
 * - `onLimpiarFiltros`   el «Limpiar filtros» del vacío con filtros.
 * - `textoLimpiar`       su texto. Por defecto, «Limpiar filtros».
 * - `onVerLista`         vuelve a la vista Lista (la salida del error).
 * - `onResumen(n)`       opcional: cuántas provincias tienen proyectos con estos filtros, o null si todavía no se sabe.
 * - `habilitado`         false para no pedir todavía las cantidades (Explorar espera al catálogo de habilidades).
 * - `cargarMapa`         solo para /catalogo y los tests: reemplaza el import de MapaLeaflet.jsx.
 */
export default function MapaProyectos({
  filtros,
  provinciaElegida = null,
  destinoDe,
  conFiltros = false,
  onLimpiarFiltros,
  textoLimpiar = 'Limpiar filtros',
  onVerLista,
  onResumen,
  habilitado = true,
  cargarMapa = cargarMapaDeLeaflet,
}) {
  const nivelDeVacio = useNivelDeTitulo(3);
  const idTituloLista = `mapa-${useId()}-provincias`;
  const escritorio = useEscritorio();
  const navegar = useNavigate();
  const { usuario } = useSesion();
  const [MapaDeLeaflet] = useState(() => lazy(cargarMapa));

  const provincias = useProvincias();
  const cantidades = useCantidadesPorProvincia(filtros, provincias.data, { habilitado });

  // Se arman en cada dibujo (son 24): useQueries devuelve un arreglo nuevo cada vez. MapaLeaflet rehace los
  // marcadores solo si cambia lo que muestran.
  const filas = (provincias.data ?? []).map((provincia, i) => {
    const total = cantidades[i]?.data;
    return {
      id: provincia.id,
      nombre: provincia.nombre,
      total,
      numero: numero(total),
      texto: cantidadDe(total, 'proyecto'),
      href: destinoDe(provincia.id),
      centro: centroideDe(provincia.id),
      elegida: provincia.id === provinciaElegida,
    };
  });
  const marcadores = filas.filter((fila) => fila.centro && fila.total > 0);
  const conProyectos = filas.filter((fila) => fila.total > 0);
  const sinProyectos = filas.filter((fila) => !(fila.total > 0));

  const fallaron = [provincias, ...cantidades].filter((consulta) => consulta.isError);
  const cargando = provincias.isPending || cantidades.some((consulta) => consulta.isPending);
  const actualizando = cantidades.some((consulta) => consulta.isPlaceholderData);

  // Mientras carga, se actualiza o falla no hay resumen: el contador de Explorar queda vacío y se anuncia al llegar
  const resumen = fallaron.length > 0 || cargando || actualizando ? null : conProyectos.length;
  useEffect(() => {
    onResumen?.(resumen);
  }, [onResumen, resumen]);
  // Al desmontarse (Explorar pasa a la lista) se borra: al volver, el contador no anuncia la cifra vieja
  const avisarResumen = useRef(onResumen);
  useEffect(() => {
    avisarResumen.current = onResumen;
  }, [onResumen]);
  useEffect(() => () => avisarResumen.current?.(null), []);

  if (fallaron.length > 0) {
    return (
      <Banner
        titulo="No pudimos cargar los proyectos por provincia"
        onReintentar={() => fallaron.forEach((consulta) => consulta.refetch())}
        reintentando={fallaron.some((consulta) => consulta.isFetching)}
        acciones={
          <Button variante="contorno" onClick={onVerLista}>
            Ver la lista de proyectos
          </Button>
        }
      >
        <p>{fallaron[0].error?.frase ?? FRASES.INESPERADO}</p>
        <p>Mientras tanto, la lista de proyectos sigue disponible.</p>
      </Banner>
    );
  }

  const vacio = !cargando && filas.every((fila) => !fila.total);
  const hayBusqueda = Boolean(filtros?.q?.trim());

  const mapa = (
    <div key="mapa" className={styles.marco}>
      {escritorio && <SkipLink destino={idTituloLista}>Ir a la lista de provincias</SkipLink>}
      <MapaQuePuedeFallar>
        <Suspense fallback={<Skeleton cargando etiqueta="Cargando el mapa…" forma="tarjeta" />}>
          <MapaDeLeaflet marcadores={marcadores} onNavegar={navegar} />
        </Suspense>
      </MapaQuePuedeFallar>
    </div>
  );

  const lista = (
    <section key="lista" aria-labelledby={idTituloLista} className={styles.provincias}>
      <Encabezado nivel={3} id={idTituloLista} tabIndex={-1} className={styles.tituloLista}>
        Proyectos por provincia
      </Encabezado>
      <p className={styles.ayuda}>
        Cada provincia suma los proyectos de sus colectivos y los de colectivos que trabajan en todo
        el país, así que un proyecto puede contar en varias. Se aplican los filtros de la lista,
        salvo la provincia.
      </p>
      {conProyectos.length > 0 && (
        <div className={styles.tabla}>
          {/* Encabezado solo visual: cada enlace ya dice «‹Provincia›: N proyectos» */}
          <div className={styles.cabeza} aria-hidden="true">
            <span>Provincia</span>
            <span>Proyectos</span>
          </div>
          <ul className={styles.lista}>
            {conProyectos.map((fila) => (
              <li key={fila.id} className={styles.fila}>
                <Link
                  to={fila.href}
                  className={styles.enlace}
                  aria-current={fila.elegida ? 'true' : undefined}
                >
                  <span className={styles.nombre}>{fila.nombre}</span>
                  <span className="visually-hidden">:</span>{' '}
                  <span className={styles.cantidad}>
                    {fila.numero}{' '}
                    {/* El espacio va suelto: dentro del span oculto, el nombre accesible lo recorta */}
                    <span className="visually-hidden">{plural(fila.total, 'proyecto')}</span>
                  </span>
                </Link>
                {fila.elegida && <span className={styles.elegida}>Provincia del filtro</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
      {sinProyectos.length > 0 && (
        <details className={styles.ceros}>
          <summary className={styles.resumenCeros}>
            {cantidadDe(sinProyectos.length, 'provincia')} sin proyectos
            {conFiltros ? ' con estos filtros' : ''}
          </summary>
          <ul className={styles.listaCeros}>
            {sinProyectos.map((fila) => (
              <li key={fila.id}>
                {fila.elegida ? `${fila.nombre} (provincia del filtro)` : fila.nombre}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );

  return (
    <Skeleton cargando={cargando} etiqueta="Cargando los proyectos por provincia…" forma="lineas">
      {vacio ? (
        conFiltros ? (
          <EmptyState
            nivel={nivelDeVacio}
            titulo="Ninguna provincia tiene proyectos con estos filtros"
            descripcion={
              hayBusqueda
                ? 'Probá con otras palabras o quitá algún filtro para ver más proyectos en el mapa.'
                : 'Quitá algún filtro para ver más proyectos en el mapa.'
            }
          >
            <Button variante="principal" onClick={onLimpiarFiltros}>
              {textoLimpiar}
            </Button>
          </EmptyState>
        ) : (
          <EmptyState
            nivel={nivelDeVacio}
            titulo="Todavía no hay proyectos publicados"
            descripcion="Los proyectos aparecen en el mapa cuando un colectivo los publica."
          >
            {!usuario && (
              <Button as={Link} to="/registro/colectivo" variante="principal">
                Sumar mi colectivo
              </Button>
            )}
          </EmptyState>
        )
      ) : (
        <div className={styles.vista} aria-busy={actualizando ? 'true' : undefined}>
          {/* Con `key`, React mueve los dos bloques al cambiar de ancho, sin volver a montar el mapa */}
          {escritorio ? [mapa, lista] : [lista, mapa]}
        </div>
      )}
    </Skeleton>
  );
}

/**
 * Si el código del mapa no llega (sin red al pedir el módulo de Leaflet) o Leaflet falla al dibujar, queda un aviso
 * en el lugar del mapa y la lista equivalente sigue a la vista.
 */
class MapaQuePuedeFallar extends Component {
  constructor(props) {
    super(props);
    this.state = { fallo: false };
  }

  static getDerivedStateFromError() {
    return { fallo: true };
  }

  render() {
    if (this.state.fallo) {
      return (
        <Banner tipo="aviso" titulo="No pudimos mostrar el mapa">
          <p>
            La lista de provincias tiene la misma información: elegí una para ver sus proyectos.
          </p>
        </Banner>
      );
    }
    return this.props.children;
  }
}
