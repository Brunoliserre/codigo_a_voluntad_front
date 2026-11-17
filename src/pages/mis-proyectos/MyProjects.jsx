import { useId, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useProyectosDelColectivo } from '../../api/proyectos.js';
import Encabezado from '../../catalogo/Encabezado.jsx';
import { useNivelDeTitulo } from '../../catalogo/enMuestra.js';
import Button from '../../components/Button/Button.jsx';
import EmptyState from '../../components/EmptyState/EmptyState.jsx';
import FilterBar from '../../components/FilterChip/FilterBar.jsx';
import FilterChip from '../../components/FilterChip/FilterChip.jsx';
import Pagination from '../../components/Pagination/Pagination.jsx';
import { tramoDe } from '../../components/Pagination/paginas.js';
import usePaginaEnRango from '../../components/Pagination/usePaginaEnRango.js';
import ProjectCard, { ListaDeProyectos } from '../../components/ProjectCard/ProjectCard.jsx';
import Select from '../../components/Select/Select.jsx';
import Skeleton from '../../components/Skeleton/Skeleton.jsx';
import useReservaDeFiltros from '../../layout/useReservaDeFiltros.js';
import { EstadoProyecto, ORDENES_DE_PROYECTOS, opciones, rotulo } from '../../lib/enums.js';
import { textoTramo } from '../../lib/formato.js';
import useSesion from '../../sesion/useSesion.js';
import ErrorDePantalla from '../errores/ErrorDePantalla.jsx';
import TituloDePestana from '../errores/TituloDePestana.jsx';
import { tipoDeError } from '../errores/tipoDeError.js';
import {
  P,
  conCambios,
  filtrosParaLaApi,
  hayFiltros,
  leerFiltros,
  sinFiltros,
} from './filtrosDeMisProyectos.js';
import styles from './MyProjects.module.css';

const TITULO = 'Mis proyectos';

const opcionesDeEstado = opciones(EstadoProyecto);
const opcionesDeOrden = opciones(ORDENES_DE_PROYECTOS);

/**
 * Mis proyectos (/mis-proyectos, ficha bruno-mis-proyectos.md): los proyectos del colectivo con su estado, cuántas
 * postulaciones esperan respuesta y el avance. Es el inicio del colectivo (D28): el título de cada tarjeta lleva a
 * la gestión del proyecto, donde están las postulaciones recibidas.
 *
 * - Los datos salen de useProyectosDelColectivo (src/api): el colectivo es el de la sesión (`usuario.colectivoId`). La
 *   ruta es privada (RutaPrivada, rol COLECTIVO): sin sesión o con otro rol no se llega acá.
 * - `pendientes` lo trae el backend solo para el colectivo dueño; ProjectCard lo dibuja en texto. Sin el campo, la
 *   tarjeta no dice nada de pendientes.
 * - Estado y orden van en la URL (filtrosDeMisProyectos.js): recargar o compartir conserva ambos y la página. Los
 *   filtros se aplican solos, sin «Aplicar». Cambiar uno vuelve a la página 1. Una página más allá de la última
 *   muestra la última y corrige la URL con `replace` (usePaginaEnRango).
 * - Errores: 401, 403 y 404 reemplazan la pantalla con ErrorDePantalla (la página de error trae su título y su
 *   pestaña); la red caída o un 5xx van en un aviso con «Reintentar» dentro de la lista y los filtros siguen a la vista.
 * - En /catalogo va dentro de <MuestraDePantalla>: los encabezados bajan de nivel solos (src/catalogo/enMuestra.js).
 * - Los filtros flotan debajo de la cabecera mientras se desplaza la lista (pedido de Nico, paso 4), como en Explorar y
 *   Buscar personas: useReservaDeFiltros publica su alto en --reserva-filtros, que usa el scroll-margin-top de lo que
 *   sigue (el foco no queda debajo). Con alto chico o texto grande vuelven al flujo (MyProjects.module.css).
 */
export default function MyProjects() {
  const nivelDeVacio = useNivelDeTitulo(3);
  // ProjectCard acepta del 2 al 4: en la app es 3; en la muestra, el 5 que tocaría queda en 4
  const nivelDeTarjeta = Math.min(useNivelDeTitulo(3), 4);
  const busqueda = useSearchParams();
  const [parametros, setParametros] = busqueda;
  // useId: en /catalogo hay varias pantallas en la misma página
  const idTituloLista = `mis-proyectos-${useId()}-lista`;
  const tituloLista = useRef(null);
  const filtros = leerFiltros(parametros);
  const { usuario } = useSesion();

  const proyectos = useProyectosDelColectivo(
    usuario?.colectivoId ?? null,
    filtrosParaLaApi(filtros)
  );
  const sobre = proyectos.data;
  const error = proyectos.error;
  // 401, 403 y 404 reemplazan la pantalla; el resto (red, 5xx) va en un aviso dentro de la lista
  const reemplazaLaPantalla = proyectos.isError && tipoDeError(error) !== 'red';

  // Una página más allá de la última: se muestra la última y la URL se corrige sin sumar al historial. Mientras
  // tanto (y mientras se ve el placeholder de otra página) `corrigiendo`: se sigue cargando.
  const { corrigiendo } = usePaginaEnRango(proyectos, busqueda);
  const [pantalla, setPantalla] = useState(null);
  const [filtrosFlotantes, setFiltrosFlotantes] = useState(null);
  useReservaDeFiltros(pantalla, filtrosFlotantes);

  const cambiar = (cambios) => setParametros((actuales) => conCambios(actuales, cambios));
  const conFiltros = hayFiltros(filtros);
  // El botón que se usó desaparece (ya no hay filtros): el foco va al título de la lista, que no se desmonta
  function verTodos() {
    setParametros((actuales) => sinFiltros(actuales));
    tituloLista.current?.focus();
  }

  // La página de error pone su <h1> y su título de pestaña: acá no se pone el de Mis proyectos, que lo taparía
  if (reemplazaLaPantalla) return <ErrorDePantalla error={error} />;

  const tramo = tramoDe(sobre);
  const cargando = proyectos.isPending || corrigiendo;
  const actualizando = proyectos.isPlaceholderData;
  const sinResultados = sobre && (sobre.total === 0 || !sobre.resultados?.length);

  return (
    <div ref={setPantalla} className={styles.pantalla}>
      <TituloDePestana titulo={TITULO} />
      <div className={styles.cabeza}>
        <div className={styles.cabezaTexto}>
          <Encabezado nivel={1} className={styles.titulo}>
            {TITULO}
          </Encabezado>
          <p className={styles.bajada}>
            Tus proyectos y cuántas postulaciones esperan tu respuesta.
          </p>
        </div>
        <Button as={Link} to="/mis-proyectos/nuevo" variante="principal">
          Nuevo proyecto
        </Button>
      </div>

      <div ref={setFiltrosFlotantes} className={styles.filtros}>
        <FilterBar
          hayFiltrosActivos={conFiltros}
          onLimpiarFiltros={verTodos}
          textoLimpiar="Ver todos mis proyectos"
          limpiarEnCelular={false}
        >
          <FilterChip
            etiqueta="Estado"
            leyenda="Estado del proyecto"
            multiple={false}
            opciones={opcionesDeEstado}
            valores={filtros.estado ? [filtros.estado] : []}
            onAplicar={(valores) => cambiar({ [P.ESTADO]: valores[0] ?? null })}
          />
        </FilterBar>
      </div>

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
              Tus proyectos
            </Encabezado>
            <p role="status" className={styles.contador}>
              {tramo && !cargando ? textoTramo(tramo, 'proyecto') : ''}
            </p>
          </div>
          {sobre?.total > 1 && (
            <Select
              className={styles.orden}
              etiqueta="Ordenar por"
              name={P.ORDEN}
              opciones={opcionesDeOrden}
              value={filtros.orden}
              onChange={(evento) =>
                cambiar({
                  [P.ORDEN]:
                    evento.target.value === ORDENES_DE_PROYECTOS.RECIENTES
                      ? null
                      : evento.target.value,
                })
              }
            />
          )}
        </div>

        {proyectos.isError ? (
          <ErrorDePantalla
            error={error}
            onReintentar={() => proyectos.refetch()}
            reintentando={proyectos.isFetching}
            red={{ variante: 'banner', recurso: 'tus proyectos' }}
          />
        ) : (
          <Skeleton
            cargando={cargando}
            etiqueta="Cargando tus proyectos…"
            forma="lista"
            cantidad={3}
          >
            {sinResultados ? (
              conFiltros ? (
                <EmptyState
                  nivel={nivelDeVacio}
                  titulo={`No tenés proyectos ${rotulo(EstadoProyecto, filtros.estado).toLowerCase()}s`}
                  descripcion="Probá con otro estado para ver más proyectos."
                >
                  <Button variante="principal" onClick={verTodos}>
                    Ver todos mis proyectos
                  </Button>
                </EmptyState>
              ) : (
                <EmptyState
                  nivel={nivelDeVacio}
                  titulo="Todavía no publicaste ningún proyecto"
                  descripcion="Contá qué necesita tu colectivo y recibí postulaciones de personas que programan."
                >
                  <Button as={Link} to="/mis-proyectos/nuevo" variante="principal">
                    Nuevo proyecto
                  </Button>
                </EmptyState>
              )
            ) : (
              <>
                <ListaDeProyectos className={styles.lista}>
                  {sobre?.resultados.map((proyecto) => (
                    <li key={proyecto.id}>
                      <ProjectCard
                        proyecto={proyecto}
                        enlace={`/mis-proyectos/${proyecto.id}/postulaciones`}
                        pendientes={proyecto.pendientes}
                        nivelTitulo={nivelDeTarjeta}
                      />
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
