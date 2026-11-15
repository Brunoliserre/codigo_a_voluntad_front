import { useEffect, useId, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useHabilidades, useProvincias } from '../../api/catalogos.js';
import { useProyectos } from '../../api/proyectos.js';
import Encabezado from '../../catalogo/Encabezado.jsx';
import { useEnMuestra, useNivelDeTitulo } from '../../catalogo/enMuestra.js';
import Banner from '../../components/Banner/Banner.jsx';
import Button from '../../components/Button/Button.jsx';
import Checkbox from '../../components/Checkbox/Checkbox.jsx';
import EmptyState from '../../components/EmptyState/EmptyState.jsx';
import ErrorPage from '../../components/ErrorPage/ErrorPage.jsx';
import Field from '../../components/Field/Field.jsx';
import FilterBar from '../../components/FilterChip/FilterBar.jsx';
import FilterChip from '../../components/FilterChip/FilterChip.jsx';
import Pagination from '../../components/Pagination/Pagination.jsx';
import ProjectCard from '../../components/ProjectCard/ProjectCard.jsx';
import Select from '../../components/Select/Select.jsx';
import Skeleton from '../../components/Skeleton/Skeleton.jsx';
import useTituloDocumento from '../../layout/useTituloDocumento.js';
import { EstadoProyecto, ORDENES, opciones } from '../../lib/enums.js';
import { textoTramo } from '../../lib/formato.js';
import useSesion from '../../sesion/useSesion.js';
import {
  MAX_BUSQUEDA,
  P,
  conCambios,
  filtrosParaLaApi,
  hayFiltros,
  leerFiltros,
  sinFiltros,
  tramoDe,
} from './filtrosDeExplorar.js';
import styles from './ExploreProjects.module.css';

/** Espera después de la última tecla antes de buscar: no se pide un listado por cada letra. */
export const ESPERA_BUSQUEDA_MS = 400;

const TITULO = 'Explorar proyectos';

const opcionesDeEstado = opciones(EstadoProyecto);
const opcionesDeOrden = opciones(ORDENES);

/**
 * Explorar proyectos (N-202): catálogo con filtros (lineamientos 2). Buscador, chips de filtro (desplegable en
 * escritorio y hoja inferior en el celular), orden, contador de tramo y paginador.
 *
 * - Todo vive en la URL (filtrosDeExplorar.js): recargar o compartir la dirección conserva filtros, orden y página.
 * - Los filtros se aplican solos, sin «Aplicar» (decisión 7). La búsqueda, al dejar de escribir o con Enter. Cada
 *   chip agrega una entrada al historial («atrás» deshace el filtro); escribir la reemplaza.
 * - Cambiar un filtro o el orden vuelve a la página 1. Una página más allá de la última muestra la última y corrige
 *   la URL con `replace` (lineamientos 4).
 * - Los datos salen solo de los hooks de src/api (N-200): useProyectos, useHabilidades y useProvincias.
 * - El <h1> está en todos los estados salvo 403 y 404, donde la pantalla es una ErrorPage (que trae el suyo).
 * - En /catalogo va dentro de <MuestraDePantalla>: los encabezados se escriben con el nivel de la app (Encabezado y
 *   useNivelDeTitulo bajan dos niveles en la muestra) y useEnMuestra evita el título de la pestaña y el foco.
 */
export default function ExploreProjects() {
  const enMuestra = useEnMuestra();
  const nivelDePagina = useNivelDeTitulo(1);
  const nivelDeVacio = useNivelDeTitulo(3);
  // ProjectCard acepta del 2 al 4: en la app es 3; en la muestra, el 5 que tocaría queda en 4
  const nivelDeTarjeta = Math.min(useNivelDeTitulo(3), 4);
  const [parametros, setParametros] = useSearchParams();
  // useId: en /catalogo hay varias pantallas en la misma página
  const idTituloLista = `explorar-${useId()}-proyectos`;
  const filtros = leerFiltros(parametros);
  const { usuario } = useSesion();

  const habilidades = useHabilidades();
  const provincias = useProvincias();
  const codigosConocidos = habilidades.data?.map((h) => h.codigo);
  const proyectos = useProyectos(filtrosParaLaApi(filtros, codigosConocidos));

  const sobre = proyectos.data;
  const error = proyectos.error;
  const errorDePagina = error?.status === 403 || error?.status === 404 ? error.status : null;
  const tituloPestana =
    errorDePagina === 403
      ? 'Sin permiso'
      : errorDePagina === 404
        ? 'No encontramos esta página'
        : TITULO;

  // Una página más allá de la última: se muestra la última y la URL se corrige sin sumar al historial.
  const fueraDeRango =
    Boolean(sobre) &&
    !proyectos.isPlaceholderData &&
    filtros.pagina > Math.max(sobre.totalPaginas, 1);
  useEffect(() => {
    if (!fueraDeRango) return;
    const ultima = sobre.totalPaginas;
    setParametros((actuales) => conCambios(actuales, { [P.PAGINA]: ultima > 1 ? ultima : null }), {
      replace: true,
    });
  }, [fueraDeRango, sobre, setParametros]);

  // ---------- Búsqueda: el texto del campo sigue a la URL (atrás, «Limpiar filtros») ----------
  const [texto, setTexto] = useState(filtros.q);
  const [qVisto, setQVisto] = useState(filtros.q);
  if (filtros.q !== qVisto) {
    setQVisto(filtros.q);
    setTexto(filtros.q);
  }
  const espera = useRef(null);
  useEffect(() => () => clearTimeout(espera.current), []);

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
  const conFiltros = hayFiltros(filtros);
  const textoLimpiar = filtros.q.trim() ? 'Limpiar búsqueda y filtros' : 'Limpiar filtros';

  const pestana = enMuestra ? null : <TituloDePestana titulo={tituloPestana} />;

  if (errorDePagina) {
    return (
      <>
        {pestana}
        <ErrorPage
          tipo={errorDePagina === 403 ? 'sin-permiso' : 'no-existe'}
          nivelTitulo={nivelDePagina}
          enfocar={!enMuestra}
        />
      </>
    );
  }

  const opcionesDeHabilidades = habilidades.data?.map((h) => ({
    valor: h.codigo,
    rotulo: h.titulo,
  }));
  const opcionesDeProvincia = provincias.data?.map((p) => ({ valor: p.id, rotulo: p.nombre }));
  const fallaronLasOpciones = habilidades.isError || provincias.isError;

  const tramo = tramoDe(sobre);
  const cargando = proyectos.isPending || fueraDeRango;
  const actualizando = proyectos.isPlaceholderData;

  return (
    <div className={styles.pantalla}>
      {pestana}
      <div className={styles.cabeza}>
        <Encabezado nivel={1} className={styles.titulo}>
          {TITULO}
        </Encabezado>
        <p className={styles.bajada}>
          Proyectos de colectivos que necesitan una mano con su software. No hace falta una cuenta
          para mirarlos.
        </p>
      </div>

      <form
        role="search"
        aria-label="Buscar y filtrar proyectos"
        className={styles.filtros}
        onSubmit={alBuscar}
      >
        <Field
          className={styles.buscador}
          type="search"
          etiqueta="Buscar proyectos"
          ayuda="Se busca en el título y la descripción de cada proyecto."
          name={P.Q}
          value={texto}
          onChange={alEscribir}
          maxLength={MAX_BUSQUEDA}
          autoComplete="off"
          enterKeyHint="search"
        />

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
      </form>

      <section
        aria-labelledby={idTituloLista}
        className={styles.resultados}
        aria-busy={actualizando ? 'true' : undefined}
      >
        <div className={styles.resultadosCabeza}>
          <div className={styles.resultadosTitulo}>
            <Encabezado nivel={2} id={idTituloLista} tabIndex={-1} className={styles.subtitulo}>
              Proyectos
            </Encabezado>
            <p role="status" className={styles.contador}>
              {tramo && !cargando ? textoTramo(tramo, 'proyecto') : ''}
            </p>
            {conFiltros && (
              <Button
                variante="sutil"
                tamano="chico"
                className={styles.limpiarCelular}
                onClick={limpiarFiltros}
              >
                {textoLimpiar}
              </Button>
            )}
          </div>
          <Select
            className={styles.orden}
            etiqueta="Ordenar por"
            name={P.ORDEN}
            opciones={opcionesDeOrden}
            value={filtros.orden}
            onChange={(evento) =>
              cambiar({
                [P.ORDEN]: evento.target.value === ORDENES.RECIENTES ? null : evento.target.value,
              })
            }
          />
        </div>

        {proyectos.isError ? (
          <Banner
            titulo="No pudimos cargar los proyectos"
            onReintentar={() => proyectos.refetch()}
            reintentando={proyectos.isFetching}
          >
            <p>{error.frase}</p>
          </Banner>
        ) : (
          <Skeleton cargando={cargando} etiqueta="Cargando proyectos…" forma="lista" cantidad={4}>
            {sobre && sobre.total === 0 ? (
              conFiltros ? (
                <EmptyState
                  nivel={nivelDeVacio}
                  titulo="No hay proyectos con esta búsqueda y estos filtros"
                  descripcion="Probá con otras palabras o quitá algún filtro para ver más proyectos."
                >
                  <Button variante="principal" onClick={limpiarFiltros}>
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
                <ul className={styles.lista}>
                  {sobre?.resultados.map((proyecto) => (
                    <li key={proyecto.id}>
                      <ProjectCard proyecto={proyecto} nivelTitulo={nivelDeTarjeta} />
                    </li>
                  ))}
                </ul>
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

/** Pone el título de la pestaña. Es un componente aparte para no ponerlo en /catalogo (useEnMuestra). */
function TituloDePestana({ titulo }) {
  useTituloDocumento(titulo);
  return null;
}
