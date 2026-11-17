import { useEffect, useId, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useHabilidades } from '../../api/catalogos.js';
import { useColaboradoras } from '../../api/colaboradoras.js';
import { useProyectosDelColectivo } from '../../api/proyectos.js';
import Encabezado from '../../catalogo/Encabezado.jsx';
import { useNivelDeTitulo } from '../../catalogo/enMuestra.js';
import Banner from '../../components/Banner/Banner.jsx';
import Button from '../../components/Button/Button.jsx';
import EmptyState from '../../components/EmptyState/EmptyState.jsx';
import Field from '../../components/Field/Field.jsx';
import FilterBar from '../../components/FilterChip/FilterBar.jsx';
import FilterChip from '../../components/FilterChip/FilterChip.jsx';
import Pagination from '../../components/Pagination/Pagination.jsx';
import { tramoDe } from '../../components/Pagination/paginas.js';
import usePaginaEnRango from '../../components/Pagination/usePaginaEnRango.js';
import PersonaCard from '../../components/PersonaCard/PersonaCard.jsx';
import Skeleton from '../../components/Skeleton/Skeleton.jsx';
import useReservaDeFiltros from '../../layout/useReservaDeFiltros.js';
import { textoTramo } from '../../lib/formato.js';
import useSesion from '../../sesion/useSesion.js';
import ErrorDePantalla from '../errores/ErrorDePantalla.jsx';
import TituloDePestana from '../errores/TituloDePestana.jsx';
import { tipoDeError } from '../errores/tipoDeError.js';
import {
  FILTROS_PROYECTOS_ACTIVOS,
  MAX_BUSQUEDA,
  P,
  conCambios,
  depurarFiltros,
  esperaElCatalogo,
  filtrosParaLaApi,
  hayFiltros,
  leerFiltros,
  sinFiltros,
} from './filtrosDeBuscarPersonas.js';
import styles from './SearchCollaborators.module.css';

/** Espera después de la última tecla antes de buscar, como en Explorar. */
export const ESPERA_BUSQUEDA_MS = 400;

const TITULO = 'Buscar personas';

/**
 * El chip «Mensajes»: una sola opción (como «Estado» en Explorar). Sin elegir, todas; «Limpiar» del panel o «Limpiar
 * filtros» vuelven a todas. Los valores son el texto de ?aceptaMensajes=. «No reciben mensajes» dice lo mismo que la
 * nota de PersonaCard («… no recibe mensajes por la plataforma»).
 */
const OPCIONES_DE_MENSAJES = Object.freeze([
  { valor: 'true', rotulo: 'Pueden recibir mensajes' },
  { valor: 'false', rotulo: 'No reciben mensajes' },
]);

/**
 * Buscar personas (N-115, ficha bruno-buscar-colaboradoras.md): catálogo con filtros, el mismo patrón que Explorar
 * (src/pages/explorar/ExploreProjects.jsx). Buscador, chip «Habilidades», contador de tramo y paginador.
 *
 * - Todo vive en la URL (filtrosDeBuscarPersonas.js). Los filtros se aplican solos (decisiones 7 y 11); la búsqueda,
 *   al dejar de escribir o con Enter. Cambiar un filtro vuelve a la página 1; una página más allá de la última
 *   muestra la última (usePaginaEnRango).
 * - El chip trae a las personas con ALGUNA de las habilidades elegidas, no con todas, y su leyenda lo dice.
 * - El chip «Mensajes» (?aceptaMensajes=true|false, decisión 90) deja ver solo a quienes pueden recibir mensajes por
 *   la plataforma o solo a quienes no; sin elegir, todas. Cuenta para «Limpiar filtros» como los otros.
 * - Sin proyecto activo, un único Banner arriba de la búsqueda lo dice, con «Nuevo proyecto»; cada «Enviar mensaje»
 *   queda inactivo y lo enlaza con aria-describedby (decisión 45). Mientras se sabe si hay proyectos activos (o si
 *   ese pedido falla), las tarjetas no se bloquean: el backend igual valida al enviar.
 * - Errores con ErrorDePantalla: 401, 403 y 404 reemplazan la pantalla; la red caída o un 5xx van en un aviso dentro
 *   de la lista y la búsqueda sigue a la vista. Si fallan solo las habilidades, el chip no se dibuja y un aviso chico
 *   ofrece reintentar.
 * - El buscador y el chip flotan debajo de la cabecera mientras se desplazan los resultados (pedido de Nico, paso 4),
 *   como en Explorar; con alto chico o texto grande vuelven al flujo (SearchCollaborators.module.css). Por eso el
 *   aviso de habilidades va fuera del formulario: no flota. Su alto lo publica useReservaDeFiltros en
 *   --reserva-filtros, que usa el scroll-margin-top de lo que sigue: el foco no queda debajo.
 * - Quién la ve lo resuelve RutaPrivada (solo el colectivo, X-09): la pantalla no define un 403 propio.
 */
export default function SearchCollaborators() {
  const nivelDeVacio = useNivelDeTitulo(3);
  // PersonaCard acepta del 2 al 4: en la app es 3; en la muestra, el 5 que tocaría queda en 4
  const nivelDeTarjeta = Math.min(useNivelDeTitulo(3), 4);
  const busqueda = useSearchParams();
  const [parametros, setParametros] = busqueda;
  const idBase = useId();
  const idTituloLista = `personas-${idBase}-lista`;
  const idSinProyecto = `personas-${idBase}-sin-proyecto`;
  const tituloLista = useRef(null);
  const [pantalla, setPantalla] = useState(null);
  const [formulario, setFormulario] = useState(null);
  const filtrosDeLaUrl = leerFiltros(parametros);
  const { usuario } = useSesion();

  const habilidades = useHabilidades();
  const codigosConocidos = habilidades.data?.map((h) => h.codigo);
  const filtros = depurarFiltros(filtrosDeLaUrl, codigosConocidos);
  const personas = useColaboradoras(
    filtrosParaLaApi(filtrosDeLaUrl, codigosConocidos),
    esperaElCatalogo(filtrosDeLaUrl, habilidades) ? { enabled: false } : {}
  );
  const proyectosActivos = useProyectosDelColectivo(
    usuario?.colectivoId,
    FILTROS_PROYECTOS_ACTIVOS
  );
  const sinProyectoActivo = proyectosActivos.isSuccess && proyectosActivos.data.total === 0;

  const sobre = personas.data;
  const error = personas.error;
  const reemplazaLaPantalla = personas.isError && tipoDeError(error) !== 'red';
  const { corrigiendo } = usePaginaEnRango(personas, busqueda);
  useReservaDeFiltros(pantalla, formulario);

  // ---------- Búsqueda: el texto del campo sigue a la URL («atrás», «Limpiar filtros») ----------
  const [texto, setTexto] = useState(filtros.q);
  const [qVisto, setQVisto] = useState(filtros.q);
  if (filtros.q !== qVisto) {
    setQVisto(filtros.q);
    setTexto(filtros.q);
  }
  const espera = useRef(null);
  useEffect(() => () => clearTimeout(espera.current), []);
  // Si `q` cambió por navegación, la búsqueda pendiente ya no corresponde
  useEffect(() => clearTimeout(espera.current), [filtros.q]);

  function aplicarBusqueda(valor) {
    clearTimeout(espera.current);
    setParametros(
      (actuales) => conCambios(actuales, { [P.Q]: valor.trim() === '' ? null : valor }),
      { replace: true }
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
  function limpiarFiltros() {
    clearTimeout(espera.current);
    setParametros((actuales) => sinFiltros(actuales));
  }
  // El botón que se usó desaparece: el foco va al título de la lista, que no se desmonta
  function limpiarYVolverALaLista() {
    limpiarFiltros();
    tituloLista.current?.focus();
  }
  const conFiltros = hayFiltros(filtros);

  if (reemplazaLaPantalla) return <ErrorDePantalla error={error} />;

  const opcionesDeHabilidades = habilidades.data?.map((h) => ({
    valor: h.codigo,
    rotulo: h.titulo,
  }));
  const tramo = tramoDe(sobre);
  const cargando = personas.isPending || corrigiendo;
  const actualizando = personas.isPlaceholderData;

  return (
    <div ref={setPantalla} className={styles.pantalla}>
      <TituloDePestana titulo={TITULO} />
      <div className={styles.cabeza}>
        <Encabezado nivel={1} className={styles.titulo}>
          {TITULO}
        </Encabezado>
        <p className={styles.bajada}>
          Personas registradas para colaborar. Filtrá por habilidad y escribiles desde uno de tus
          proyectos.
        </p>
      </div>

      {sinProyectoActivo && (
        // El id va en un envoltorio: Banner no pasa props extra a su elemento
        <div id={idSinProyecto}>
          <Banner
            tipo="aviso"
            anuncio="ninguno"
            titulo="Todavía no tenés proyectos activos"
            acciones={
              <Button as={Link} to="/mis-proyectos/nuevo" variante="sutil" tamano="chico">
                Nuevo proyecto
              </Button>
            }
          >
            <p>
              Para escribirle a alguien necesitás un proyecto activo: el mensaje sale desde uno de
              tus proyectos.
            </p>
          </Banner>
        </div>
      )}

      <form
        role="search"
        aria-label="Buscar y filtrar personas"
        ref={setFormulario}
        className={styles.filtros}
        onSubmit={alBuscar}
      >
        <Field
          className={styles.buscador}
          type="search"
          etiqueta="Buscar por nombre o presentación"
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
            limpiarEnCelular={false}
          >
            {opcionesDeHabilidades && (
              <FilterChip
                etiqueta="Habilidades"
                leyenda="Personas con alguna de estas habilidades"
                opciones={opcionesDeHabilidades}
                valores={filtros.habilidades}
                onAplicar={(valores) =>
                  setParametros((actuales) => conCambios(actuales, { [P.HABILIDAD]: valores }))
                }
              />
            )}
            <FilterChip
              etiqueta="Mensajes"
              leyenda="Si reciben mensajes por la plataforma"
              multiple={false}
              opciones={OPCIONES_DE_MENSAJES}
              valores={filtros.aceptaMensajes === null ? [] : [String(filtros.aceptaMensajes)]}
              onAplicar={(valores) =>
                setParametros((actuales) =>
                  conCambios(actuales, { [P.ACEPTA_MENSAJES]: valores[0] ?? null })
                )
              }
              ayuda="Sin elegir, se muestran todas las personas."
            />
          </FilterBar>
        </div>
      </form>

      {habilidades.isError && (
        <Banner
          tipo="aviso"
          titulo="No pudimos cargar las habilidades."
          onReintentar={() => habilidades.refetch()}
          reintentando={habilidades.isFetching}
        >
          <p>Podés seguir buscando por nombre o presentación.</p>
        </Banner>
      )}

      <section
        aria-labelledby={idTituloLista}
        className={styles.resultados}
        aria-busy={actualizando ? 'true' : undefined}
      >
        <div className={styles.resultadosTitulo}>
          <Encabezado
            nivel={2}
            id={idTituloLista}
            ref={tituloLista}
            tabIndex={-1}
            className={styles.subtitulo}
          >
            Personas
          </Encabezado>
          <p role="status" className={styles.contador}>
            {cargando ? 'Buscando…' : tramo ? textoTramo(tramo, 'persona') : ''}
          </p>
          {conFiltros && (
            <Button
              variante="sutil"
              tamano="chico"
              className={styles.limpiarCelular}
              onClick={limpiarYVolverALaLista}
            >
              Limpiar filtros
            </Button>
          )}
        </div>

        {personas.isError ? (
          <ErrorDePantalla
            error={error}
            onReintentar={() => personas.refetch()}
            reintentando={personas.isFetching}
            red={{ variante: 'banner', recurso: 'las personas' }}
          />
        ) : (
          <Skeleton cargando={cargando} etiqueta="Buscando personas…" forma="lista" cantidad={4}>
            {sobre && (sobre.total === 0 || !sobre.resultados?.length) ? (
              conFiltros ? (
                <EmptyState
                  nivel={nivelDeVacio}
                  titulo="No encontramos personas con esos filtros"
                  descripcion="Probá con menos filtros o con otra palabra."
                >
                  <Button variante="principal" onClick={limpiarYVolverALaLista}>
                    Limpiar filtros
                  </Button>
                </EmptyState>
              ) : (
                <EmptyState
                  nivel={nivelDeVacio}
                  titulo="Todavía no hay personas registradas para colaborar"
                  descripcion="Cuando alguien se registre, va a aparecer acá."
                />
              )
            ) : (
              <>
                <ul className={styles.lista}>
                  {sobre?.resultados.map((persona) => (
                    <li key={persona.id}>
                      <PersonaCard
                        persona={persona}
                        nivelTitulo={nivelDeTarjeta}
                        idMotivoSinMensaje={sinProyectoActivo ? idSinProyecto : undefined}
                      />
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
