import { Component, lazy, Suspense, useId, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useProvincias } from '../../api/catalogos.js';
import Encabezado from '../../catalogo/Encabezado.jsx';
import { useNivelDeTitulo } from '../../catalogo/enMuestra.js';
import { centroideDe } from '../../lib/centroides.js';
import { FRASES } from '../../lib/errores.js';
import { cantidadDe, numero } from '../../lib/formato.js';
import Banner from '../Banner/Banner.jsx';
import Button from '../Button/Button.jsx';
import EmptyState from '../EmptyState/EmptyState.jsx';
import useSesion from '../../sesion/useSesion.js';
import Skeleton from '../Skeleton/Skeleton.jsx';
import { useCantidadesPorProvincia } from './cantidadesPorProvincia.js';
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
 * - Estados: cargando (esqueleto), con datos, vacío (ninguna provincia tiene proyectos) y error (aviso con
 *   «Reintentar» y «Ver la lista de proyectos»). Los 401, 403 y 404 de /proyectos ya los atiende la lista de Explorar,
 *   que pide el mismo recurso.
 *
 * Props
 * - `filtros`            los de useProyectos (filtrosParaLaApi de Explorar). Se ignoran provincia, orden y página.
 * - `provinciaElegida`   el id de la provincia del filtro, o null.
 * - `destinoDe(id)`      la ruta (con su query) de Explorar filtrado por esa provincia, en la vista Lista.
 * - `conFiltros`         si hay filtros que dejan proyectos afuera (sin contar la provincia): elige el vacío.
 * - `onLimpiarFiltros`   el «Limpiar filtros» del vacío con filtros.
 * - `textoLimpiar`       su texto. Por defecto, «Limpiar filtros».
 * - `onVerLista`         vuelve a la vista Lista (la salida del error).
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
  habilitado = true,
  cargarMapa = cargarMapaDeLeaflet,
}) {
  const nivelDeVacio = useNivelDeTitulo(3);
  const idTituloLista = `mapa-${useId()}-provincias`;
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

  const fallaron = [provincias, ...cantidades].filter((consulta) => consulta.isError);
  const cargando = provincias.isPending || cantidades.some((consulta) => consulta.isPending);
  const actualizando = cantidades.some((consulta) => consulta.isPlaceholderData);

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

  return (
    <Skeleton cargando={cargando} etiqueta="Cargando los proyectos por provincia…" forma="lineas">
      {vacio ? (
        conFiltros ? (
          <EmptyState
            nivel={nivelDeVacio}
            titulo="Ninguna provincia tiene proyectos con estos filtros"
            descripcion="Probá con otras palabras o quitá algún filtro para ver más proyectos en el mapa."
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
          <div className={styles.marco}>
            <MapaQuePuedeFallar>
              <Suspense
                fallback={<Skeleton cargando etiqueta="Cargando el mapa…" forma="tarjeta" />}
              >
                <MapaDeLeaflet marcadores={marcadores} onNavegar={navegar} />
              </Suspense>
            </MapaQuePuedeFallar>
          </div>

          <section aria-labelledby={idTituloLista} className={styles.provincias}>
            <Encabezado nivel={3} id={idTituloLista} className={styles.tituloLista}>
              Proyectos por provincia
            </Encabezado>
            <p className={styles.ayuda}>
              Cada provincia cuenta los proyectos de sus colectivos y también los de colectivos que
              trabajan en todo el país, así que un mismo proyecto puede aparecer en varias. Se
              aplican los mismos filtros que en la lista, salvo la provincia.
            </p>
            <ul className={styles.lista}>
              {filas.map((fila) => (
                <li key={fila.id} className={styles.fila}>
                  {fila.total > 0 ? (
                    <Link
                      to={fila.href}
                      className={styles.enlace}
                      aria-current={fila.elegida ? 'true' : undefined}
                    >
                      <span className={styles.nombre}>{fila.nombre}</span>
                      <span className="visually-hidden">:</span>{' '}
                      <span className={styles.cantidad}>{fila.texto}</span>
                    </Link>
                  ) : (
                    <p className={styles.sinEnlace}>
                      <span className={styles.nombre}>{fila.nombre}</span>
                      <span className="visually-hidden">:</span>{' '}
                      <span className={styles.cantidad}>{fila.texto}</span>
                    </p>
                  )}
                  {fila.elegida && <span className={styles.elegida}>Provincia del filtro</span>}
                </li>
              ))}
            </ul>
          </section>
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
