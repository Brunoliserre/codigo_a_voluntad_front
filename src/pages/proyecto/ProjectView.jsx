import { Link } from 'react-router-dom';
import { useProyecto } from '../../api/proyectos.js';
import AvanceProyecto from '../../components/AvanceProyecto/AvanceProyecto.jsx';
import Banner from '../../components/Banner/Banner.jsx';
import Breadcrumbs from '../../components/Breadcrumbs/Breadcrumbs.jsx';
import Button from '../../components/Button/Button.jsx';
import EmptyState from '../../components/EmptyState/EmptyState.jsx';
import ErrorPage from '../../components/ErrorPage/ErrorPage.jsx';
import Icon from '../../components/Icon/Icon.jsx';
import LogroList from '../../components/LogroList/LogroList.jsx';
import Skeleton from '../../components/Skeleton/Skeleton.jsx';
import StatusPill from '../../components/StatusPill/StatusPill.jsx';
import SectionNav from '../../layout/SectionNav.jsx';
import useSeccionActiva from '../../layout/useSeccionActiva.js';
import useTituloDocumento from '../../layout/useTituloDocumento.js';
import { EstadoProyecto, Rol, rotulo, tono } from '../../lib/enums.js';
import { cantidadDe, textoCupo } from '../../lib/formato.js';
import useSesion from '../../sesion/useSesion.js';
import ProfileCard from './ProfileCard.jsx';
import TeamGroup from './TeamGroup.jsx';
import {
  IDS_DE_SECCIONES,
  SECCIONES,
  enlaceWeb,
  equipoDelPerfil,
  resumenDeLugares,
  textoUbicacion,
} from './proyecto.js';
import styles from './ProjectView.module.css';

const TITULO_NO_EXISTE = 'No encontramos este proyecto';
const TITULO_ERROR = 'No pudimos cargar el proyecto';
const TITULO_CARGANDO = 'Cargando el proyecto';

/** El título de la pestaña: un componente aparte para no ponerlo cuando la pantalla es una muestra de /catalogo. */
function TituloDePestana({ titulo }) {
  useTituloDocumento(titulo);
  return null;
}

/** Un encabezado del nivel que toca (en /catalogo, la pantalla baja dos niveles). */
function Encabezado({ nivel, ...resto }) {
  const Etiqueta = `h${Math.min(6, Math.max(1, nivel))}`;
  return <Etiqueta {...resto} />;
}

function Enlaces({ proyecto }) {
  const codigo = enlaceWeb(proyecto.enlaceCodigoFuente);
  const sitio = enlaceWeb(proyecto.enlaceSistema);
  return (
    <ul className={styles.enlaces}>
      <li>
        {codigo ? (
          <Button href={codigo} variante="contorno" tamano="chico" icono={<Icon nombre="codigo" />}>
            Ver el código fuente
          </Button>
        ) : (
          <p className={styles.sinEnlace}>Todavía no hay un repositorio público.</p>
        )}
      </li>
      <li>
        {sitio ? (
          <Button href={sitio} variante="contorno" tamano="chico" icono={<Icon nombre="sitio" />}>
            Abrir el sitio en producción
          </Button>
        ) : (
          <p className={styles.sinEnlace}>Todavía no hay un sitio en producción.</p>
        )}
      </li>
    </ul>
  );
}

function Cabecera({ proyecto, nivel, esDueno }) {
  const ubicacion = textoUbicacion(proyecto.colectivo);
  const nombreColectivo = proyecto.colectivo?.nombre?.trim();
  const parrafos = String(proyecto.descripcion ?? '')
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className={styles.cabecera}>
      <div className={styles.principal}>
        <Breadcrumbs
          items={[{ texto: 'Explorar proyectos', href: '/proyectos' }, { texto: proyecto.titulo }]}
        />
        <Encabezado nivel={nivel} className={styles.titulo}>
          {proyecto.titulo}
        </Encabezado>
        <div className={styles.datos}>
          {nombreColectivo || ubicacion ? (
            <p className={styles.colectivo}>
              {nombreColectivo ? <strong>{nombreColectivo}</strong> : null}
              {ubicacion ? (
                <span className={styles.ubicacion}>
                  <Icon nombre="pin" />
                  {ubicacion}
                </span>
              ) : null}
            </p>
          ) : null}
          <p className={styles.estado}>
            <span className="visually-hidden">Estado del proyecto: </span>
            <StatusPill
              texto={rotulo(EstadoProyecto, proyecto.estado)}
              tono={tono(EstadoProyecto, proyecto.estado)}
            />
          </p>
        </div>
        {parrafos.map((parrafo, i) => (
          <p key={i} className={styles.descripcion}>
            {parrafo}
          </p>
        ))}
        {esDueno ? (
          <p>
            <Button as={Link} to={`/mis-proyectos/${proyecto.id}`} variante="secundario">
              Gestionar el proyecto
            </Button>
          </p>
        ) : null}
      </div>

      <aside className={styles.ficha} aria-labelledby={`ficha-${proyecto.id}`}>
        <Encabezado nivel={nivel + 1} id={`ficha-${proyecto.id}`} className={styles.tituloFicha}>
          El proyecto en marcha
        </Encabezado>
        {(proyecto.logros ?? []).length > 0 ? (
          <AvanceProyecto porcentaje={proyecto.porcentajeActual} />
        ) : (
          <AvanceProyecto total={0} />
        )}
        <Enlaces proyecto={proyecto} />
      </aside>
    </div>
  );
}

function Perfiles({ proyecto, nivel, puedePostularse, sinCuenta, rolSinPostulacion }) {
  const perfiles = proyecto.perfiles ?? [];
  const H3 = nivel + 2;
  if (perfiles.length === 0) {
    return (
      <EmptyState
        nivel={H3}
        titulo="Este proyecto todavía no tiene perfiles"
        descripcion="El colectivo todavía no cargó qué perfiles busca, así que por ahora no hay dónde postularse."
      >
        <Button as={Link} to="/proyectos" variante="principal">
          Explorar otros proyectos
        </Button>
      </EmptyState>
    );
  }
  const algunoAcepta = proyecto.aceptaPostulaciones;
  return (
    <>
      <ul className={styles.perfiles}>
        {perfiles.map((perfil) => (
          <ProfileCard
            key={perfil.id}
            proyecto={proyecto}
            perfil={perfil}
            puedePostularse={puedePostularse}
            nivel={H3}
          />
        ))}
      </ul>
      {algunoAcepta && sinCuenta ? (
        <p className={styles.nota}>
          Para postularte hace falta una cuenta. Tu contacto lo ve el colectivo recién cuando acepta
          tu postulación.
        </p>
      ) : null}
      {algunoAcepta && puedePostularse && !sinCuenta ? (
        <p className={styles.nota}>
          Tu contacto lo ve el colectivo recién cuando acepta tu postulación.
        </p>
      ) : null}
      {algunoAcepta && rolSinPostulacion ? (
        <p className={styles.nota}>
          Solo las cuentas para colaborar pueden postularse a un perfil.
        </p>
      ) : null}
    </>
  );
}

function Equipo({ proyecto, nivel, puedePostularse }) {
  const perfiles = proyecto.perfiles ?? [];
  const hayAlguien = perfiles.some((perfil) => {
    const { ocupantes, participaron } = equipoDelPerfil(proyecto, perfil.id);
    return ocupantes.length > 0 || participaron.length > 0;
  });
  if (!hayAlguien) {
    return (
      <EmptyState
        nivel={nivel + 2}
        titulo="Todavía no hay nadie en el equipo"
        descripcion="Cada persona aparece acá cuando el colectivo acepta su postulación."
      />
    );
  }
  const { ocupados, lugares, sinLimite } = resumenDeLugares(proyecto);
  const resumen =
    lugares > 0 && !sinLimite
      ? `${textoCupo(ocupados, lugares)}.`
      : `${cantidadDe(ocupados, 'persona')} en el equipo.`;
  const hayAnonimas = (proyecto.colaboraciones ?? []).some((c) => c.anonima);
  return (
    <>
      <p className={styles.intro}>{resumen} Quién ocupa cada lugar, por perfil.</p>
      <div className={styles.equipo}>
        {perfiles.map((perfil) => (
          <TeamGroup
            key={perfil.id}
            proyecto={proyecto}
            perfil={perfil}
            puedePostularse={puedePostularse}
            nivel={nivel + 2}
          />
        ))}
      </div>
      {hayAnonimas ? (
        <p className={styles.nota}>
          «Persona anónima»: eligió no mostrar su nombre en la página pública. El colectivo sí lo
          ve.
        </p>
      ) : null}
    </>
  );
}

function Avance({ proyecto, nivel }) {
  const logros = proyecto.logros ?? [];
  if (logros.length === 0) {
    return (
      <EmptyState
        nivel={nivel + 2}
        titulo="Todavía no hay logros cargados"
        descripcion="Cuando el colectivo cargue los logros del proyecto, se ven acá con su avance."
      />
    );
  }
  return (
    <>
      <p className={styles.intro}>
        Los logros los carga el colectivo a medida que el equipo los termina.
      </p>
      <LogroList logros={logros} porcentajeActual={proyecto.porcentajeActual} />
    </>
  );
}

function Contenido({ proyecto, nivel }) {
  const { usuario } = useSesion();
  const { activa, unaPorVez } = useSeccionActiva(IDS_DE_SECCIONES);
  const sinCuenta = !usuario;
  const esColaboradora = usuario?.rol === Rol.COLABORADORA;
  const puedePostularse = sinCuenta || esColaboradora;
  const esDueno =
    usuario?.rol === Rol.COLECTIVO &&
    Boolean(usuario.colectivoId) &&
    usuario.colectivoId === proyecto.colectivoId;

  const cuerpos = {
    perfiles: (
      <Perfiles
        proyecto={proyecto}
        nivel={nivel}
        puedePostularse={puedePostularse}
        sinCuenta={sinCuenta}
        rolSinPostulacion={!puedePostularse}
      />
    ),
    equipo: <Equipo proyecto={proyecto} nivel={nivel} puedePostularse={puedePostularse} />,
    avance: <Avance proyecto={proyecto} nivel={nivel} />,
  };

  return (
    <div className={styles.pagina}>
      <Cabecera proyecto={proyecto} nivel={nivel} esDueno={esDueno} />
      <SectionNav modo="anclas" etiqueta="Secciones del proyecto" items={SECCIONES} />
      {SECCIONES.map(({ id, texto }) => (
        <section
          key={id}
          id={id}
          className={styles.seccion}
          aria-labelledby={`titulo-${id}`}
          hidden={unaPorVez && activa !== id}
        >
          <Encabezado nivel={nivel + 1} id={`titulo-${id}`} className={styles.tituloSeccion}>
            {texto}
          </Encabezado>
          {cuerpos[id]}
        </section>
      ))}
    </div>
  );
}

const esNoExiste = (error) => error?.status === 404 || error?.status === 400;

/**
 * Página de proyecto y avance (N-203, decisión 23): la «ficha de producto» de un proyecto en una sola ruta
 * (/proyectos/:id). Cabecera con el estado, el colectivo y su ubicación, el avance y los enlaces al repositorio y
 * al sitio; después Perfiles (cupo, estado de la búsqueda y «Postularme a ‹perfil›»), Equipo (quién ocupa cada
 * lugar, con «Persona anónima» para las anónimas, D7) y Avance y logros (LogroList, decisión 49). En escritorio se
 * ve todo con un índice de anclas; en el celular, una sección por vez con el hash en la URL (SectionNav).
 *
 * Datos: solo useProyecto (src/api/proyectos.js, N-200). Estados: cargando (Skeleton, con el <h1> desde el primer
 * dibujo), error de red o del servidor (Banner con «Reintentar»), sin permiso (403), no existe (404; también un id
 * con forma inválida, que el backend responde con 400) y, con datos, los vacíos de cada sección.
 *
 * Props
 * - `id`      id del proyecto (de la ruta).
 * - `muestra` para /catalogo: los encabezados bajan dos niveles (la vista ya tiene su <h1> y sus <h2>), no cambia el
 *             título de la pestaña y la página de error no se lleva el foco.
 */
export default function ProjectView({ id, muestra = false }) {
  const consulta = useProyecto(id);
  const nivel = muestra ? 3 : 1;
  const { data: proyecto, isPending, isError, error, refetch, isFetching } = consulta;

  let titulo;
  let cuerpo;
  if (isError && esNoExiste(error)) {
    titulo = TITULO_NO_EXISTE;
    cuerpo = (
      <ErrorPage
        tipo="no-existe"
        titulo={TITULO_NO_EXISTE}
        descripcion="Puede que el colectivo lo haya eliminado o que el enlace esté incompleto."
        acciones={[{ texto: 'Explorar proyectos', href: '/proyectos' }]}
        nivelTitulo={nivel}
        enfocar={!muestra}
      />
    );
  } else if (isError && error?.status === 403) {
    titulo = 'Sin permiso';
    cuerpo = <ErrorPage tipo="sin-permiso" nivelTitulo={nivel} enfocar={!muestra} />;
  } else if (isError) {
    titulo = TITULO_ERROR;
    cuerpo = (
      <div className={styles.pagina}>
        <Encabezado nivel={nivel} className="visually-hidden">
          Página del proyecto
        </Encabezado>
        <Banner
          titulo={TITULO_ERROR}
          onReintentar={() => refetch()}
          reintentando={isFetching}
          acciones={
            <Button as={Link} to="/proyectos" variante="contorno" tamano="chico">
              Volver a Explorar proyectos
            </Button>
          }
        >
          <p>{error?.frase}</p>
        </Banner>
      </div>
    );
  } else if (isPending) {
    titulo = TITULO_CARGANDO;
    cuerpo = (
      <div className={styles.pagina}>
        <Encabezado nivel={nivel} className="visually-hidden">
          {TITULO_CARGANDO}
        </Encabezado>
        <Skeleton cargando etiqueta={`${TITULO_CARGANDO}…`} forma="lista" cantidad={3} />
      </div>
    );
  } else {
    titulo = proyecto.titulo;
    cuerpo = <Contenido proyecto={proyecto} nivel={nivel} />;
  }

  return (
    <>
      {muestra ? null : <TituloDePestana titulo={titulo} />}
      {cuerpo}
    </>
  );
}
