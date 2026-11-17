import { useEffect, useLayoutEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useProyecto } from '../../api/proyectos.js';
import AvanceProyecto from '../../components/AvanceProyecto/AvanceProyecto.jsx';
import Banner from '../../components/Banner/Banner.jsx';
import Encabezado from '../../catalogo/Encabezado.jsx';
import { useNivelDeTitulo } from '../../catalogo/enMuestra.js';
import Breadcrumbs from '../../components/Breadcrumbs/Breadcrumbs.jsx';
import Button from '../../components/Button/Button.jsx';
import Disclosure from '../../components/Disclosure/Disclosure.jsx';
import EmptyState from '../../components/EmptyState/EmptyState.jsx';
import Icon from '../../components/Icon/Icon.jsx';
import OccupantList from '../../components/OccupantList/OccupantList.jsx';
import LogroList from '../../components/LogroList/LogroList.jsx';
import Skeleton from '../../components/Skeleton/Skeleton.jsx';
import StatusPill from '../../components/StatusPill/StatusPill.jsx';
import SectionNav from '../../layout/SectionNav.jsx';
import useSeccionActiva from '../../layout/useSeccionActiva.js';
import { EstadoProyecto, Rol, rotulo, tono } from '../../lib/enums.js';
import { cantidadDe, textoCupo } from '../../lib/formato.js';
import useSesion from '../../sesion/useSesion.js';
import ErrorDePantalla from '../errores/ErrorDePantalla.jsx';
import TituloDePestana from '../errores/TituloDePestana.jsx';
import ProfileCard from './ProfileCard.jsx';
import {
  IDS_DE_SECCIONES,
  SECCIONES,
  anclaDePerfil,
  enlaceWeb,
  equipoDelPerfil,
  estadoDelPerfil,
  resumenDeLugares,
  textoUbicacion,
} from './proyecto.js';
import styles from './ProjectView.module.css';

const TITULO_CARGANDO = 'Cargando el proyecto';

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

/**
 * `plegar` (celular, el mismo corte que las pestañas): la descripción y los enlaces van en un Disclosure, como en la
 * maqueta (proyecto.html), y «El proyecto en marcha» se achica a la barra de avance, sin la tarjeta, con su título
 * solo para lectores de pantalla y en la misma fila que el estado (el detalle sigue en la sección Avance y logros).
 * Así las pestañas y el primer
 * «Postularme» suben hacia la primera pantalla. En escritorio, todo a la vista como hasta ahora.
 */
function Cabecera({ proyecto, esDueno, plegar = false, tituloRef }) {
  const ubicacion = textoUbicacion(proyecto.colectivo);
  const nombreColectivo = proyecto.colectivo?.nombre?.trim();
  const parrafos = String(proyecto.descripcion ?? '')
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const estado = (
    <p className={styles.estado}>
      <span className="visually-hidden">Estado del proyecto: </span>
      <StatusPill
        texto={rotulo(EstadoProyecto, proyecto.estado)}
        tono={tono(EstadoProyecto, proyecto.estado)}
      />
    </p>
  );
  const ficha = (
    <aside
      className={plegar ? styles.fichaCompacta : styles.ficha}
      aria-labelledby={`ficha-${proyecto.id}`}
    >
      <Encabezado
        nivel={2}
        id={`ficha-${proyecto.id}`}
        className={plegar ? 'visually-hidden' : styles.tituloFicha}
      >
        El proyecto en marcha
      </Encabezado>
      {(proyecto.logros ?? []).length > 0 ? (
        <AvanceProyecto porcentaje={proyecto.porcentajeActual} />
      ) : (
        <AvanceProyecto total={0} />
      )}
      {plegar ? null : <Enlaces proyecto={proyecto} />}
    </aside>
  );

  return (
    <div className={styles.cabecera}>
      <div className={styles.principal}>
        <Breadcrumbs
          items={[{ texto: 'Explorar proyectos', href: '/proyectos' }, { texto: proyecto.titulo }]}
        />
        <Encabezado nivel={1} ref={tituloRef} className={styles.titulo}>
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
          {plegar ? null : estado}
        </div>
        {plegar ? (
          <>
            {/* En el celular el estado y el avance comparten una fila, así la primera pantalla llega más abajo. */}
            <div className={styles.estadoYAvance}>
              {estado}
              {ficha}
            </div>
            <Disclosure titulo="De qué se trata y enlaces">
              {parrafos.map((parrafo, i) => (
                <p key={i} className={styles.descripcion}>
                  {parrafo}
                </p>
              ))}
              <Enlaces proyecto={proyecto} />
            </Disclosure>
          </>
        ) : (
          parrafos.map((parrafo, i) => (
            <p key={i} className={styles.descripcion}>
              {parrafo}
            </p>
          ))
        )}
        {esDueno ? (
          <p>
            <Button as={Link} to={`/mis-proyectos/${proyecto.id}`} variante="secundario">
              Gestionar el proyecto
            </Button>
          </p>
        ) : null}
      </div>

      {plegar ? null : ficha}
    </div>
  );
}

function Perfiles({ proyecto, puedePostularse, sinCuenta, rolSinPostulacion }) {
  const perfiles = proyecto.perfiles ?? [];
  const nivelVacio = useNivelDeTitulo(3);
  if (perfiles.length === 0) {
    return (
      <EmptyState
        nivel={nivelVacio}
        titulo="Este proyecto todavía no tiene perfiles"
        descripcion="El colectivo todavía no cargó qué perfiles busca, así que por ahora no hay dónde postularse."
      >
        <Button as={Link} to="/proyectos" variante="principal">
          Explorar otros proyectos
        </Button>
      </EmptyState>
    );
  }
  // Las notas sobre cómo postularse solo tienen sentido si algún perfil recibe postulaciones (con todos los cupos
  // completos, el proyecto acepta pero ningún perfil)
  const algunoAcepta = perfiles.some((perfil) => estadoDelPerfil(proyecto, perfil).acepta);
  return (
    <>
      <ul className={styles.perfiles}>
        {perfiles.map((perfil) => (
          <ProfileCard
            key={perfil.id}
            proyecto={proyecto}
            perfil={perfil}
            puedePostularse={puedePostularse}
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

/** Para OccupantList: una colaboración del DTO como persona ya resuelta (D7: sin colaboradora es anónima). */
const aPersona = (c) => ({
  id: c.id,
  nombre: c.colaboradora?.nombreVisible,
  anonima: c.anonima || !c.colaboradora,
  desde: c.fechaInicio,
  hasta: c.fechaFin,
});

/**
 * Quién ocupa cada lugar de un perfil (sección Equipo, decisión 23): el título del perfil lo pone la pantalla; las
 * personas aceptadas, los lugares libres y «Participaron», OccupantList. Una colaboración anónima ocupa su lugar
 * como «Persona anónima» (D7).
 */
function EquipoDelPerfil({ proyecto, perfil, puedePostularse }) {
  const nivelParticiparon = useNivelDeTitulo(4);
  const { ocupantes, participaron } = equipoDelPerfil(proyecto, perfil.id);
  const tieneCupo = perfil.cupo !== null && perfil.cupo !== undefined;
  // Un proyecto finalizado o cancelado no tiene lugares: su equipo es historia («Participaron»). Pausado o con la
  // búsqueda cerrada, los lugares existen pero no se ofrecen: dicen «Lugar sin ocupar», no «Lugar libre».
  const terminado = [EstadoProyecto.FINALIZADO, EstadoProyecto.CANCELADO].includes(proyecto.estado);
  const libres = tieneCupo && !terminado ? Math.max(0, perfil.cupo - ocupantes.length) : 0;
  const { acepta } = estadoDelPerfil(proyecto, perfil);
  return (
    <div className={styles.grupo}>
      <Encabezado nivel={3} className={styles.tituloGrupo}>
        {perfil.descripcion}
      </Encabezado>
      <OccupantList
        ocupantes={ocupantes.map(aPersona)}
        libres={libres}
        textoLibre={acepta ? undefined : 'Lugar sin ocupar'}
        enlaceLibre={
          acepta && puedePostularse
            ? {
                to: { hash: anclaDePerfil(perfil.id) },
                texto: 'Ver el perfil para postularte',
                contexto: `a ${perfil.descripcion}`,
              }
            : undefined
        }
        // Terminado, «Todavía nadie ocupa este perfil» promete que alguien lo va a ocupar: lo dice «Participaron».
        textoVacio={
          terminado
            ? participaron.length > 0
              ? null
              : 'Nadie participó de este perfil.'
            : undefined
        }
        participaron={participaron.map(aPersona)}
        nivelParticiparon={nivelParticiparon}
      />
    </div>
  );
}

function Equipo({ proyecto, puedePostularse }) {
  const perfiles = proyecto.perfiles ?? [];
  const nivelVacio = useNivelDeTitulo(3);
  const hayAlguien = perfiles.some((perfil) => {
    const { ocupantes, participaron } = equipoDelPerfil(proyecto, perfil.id);
    return ocupantes.length > 0 || participaron.length > 0;
  });
  if (!hayAlguien) {
    return (
      <EmptyState
        nivel={nivelVacio}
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
          <EquipoDelPerfil
            key={perfil.id}
            proyecto={proyecto}
            perfil={perfil}
            puedePostularse={puedePostularse}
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

function Avance({ proyecto }) {
  const logros = proyecto.logros ?? [];
  const nivelVacio = useNivelDeTitulo(3);
  if (logros.length === 0) {
    return (
      <EmptyState
        nivel={nivelVacio}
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

/**
 * «Ver el perfil para postularte» (Equipo) lleva a `#perfil-‹id›`. En el celular eso cambia de pestaña: la sección
 * Equipo se oculta y el foco quedaría en un enlace escondido. Cuando el hash pasa a apuntar a un perfil, el foco va
 * a su tarjeta (que tiene tabIndex -1). Al entrar a la página con ese hash no se mueve: el foco lo maneja el Layout.
 */
function useFocoEnPerfil(proyecto) {
  const { hash } = useLocation();
  const anterior = useRef(hash);
  useEffect(() => {
    if (hash === anterior.current) return;
    anterior.current = hash;
    const perfil = (proyecto.perfiles ?? []).find((p) => hash === `#${anclaDePerfil(p.id)}`);
    if (!perfil) return;
    const tarjeta = document.getElementById(anclaDePerfil(perfil.id));
    tarjeta?.focus();
    tarjeta?.scrollIntoView?.({ block: 'start' });
  }, [hash, proyecto]);
}

/**
 * El estado de carga, con el <h1> desde el primer dibujo (el Layout le lleva el foco al navegar). Al desmontarse anota
 * en `focoAlSalir` (un ref de ProjectView) si el foco seguía en él: la cleanup de un efecto de layout de un árbol que
 * se borra corre antes de sacar sus nodos del DOM, así que document.activeElement todavía es el <h1>.
 */
function Cargando({ focoAlSalir }) {
  const tituloRef = useRef(null);
  useLayoutEffect(() => {
    const titulo = tituloRef.current;
    return () => {
      if (titulo && titulo.ownerDocument.activeElement === titulo) focoAlSalir.current = true;
    };
  }, [focoAlSalir]);
  return (
    <>
      <TituloDePestana titulo={TITULO_CARGANDO} />
      <div className={styles.pagina}>
        <Encabezado nivel={1} ref={tituloRef} className="visually-hidden">
          {TITULO_CARGANDO}
        </Encabezado>
        <Skeleton cargando etiqueta={`${TITULO_CARGANDO}…`} forma="lista" cantidad={3} />
      </div>
    </>
  );
}

function Contenido({ proyecto, tituloRef }) {
  const { usuario } = useSesion();
  const { activa, unaPorVez } = useSeccionActiva(IDS_DE_SECCIONES);
  useFocoEnPerfil(proyecto);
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
        puedePostularse={puedePostularse}
        sinCuenta={sinCuenta}
        rolSinPostulacion={!puedePostularse}
      />
    ),
    equipo: <Equipo proyecto={proyecto} puedePostularse={puedePostularse} />,
    avance: <Avance proyecto={proyecto} />,
  };

  return (
    <div className={unaPorVez ? `${styles.pagina} ${styles.plegada}` : styles.pagina}>
      <Cabecera proyecto={proyecto} esDueno={esDueno} plegar={unaPorVez} tituloRef={tituloRef} />
      <SectionNav modo="anclas" etiqueta="Secciones del proyecto" items={SECCIONES} />
      {SECCIONES.map(({ id, texto }) => (
        <section
          key={id}
          id={id}
          className={styles.seccion}
          aria-labelledby={`titulo-${id}`}
          hidden={unaPorVez && activa !== id}
        >
          {/* En el celular el título de la sección repite la pestaña elegida: queda solo para lectores de pantalla. */}
          <Encabezado
            nivel={2}
            id={`titulo-${id}`}
            className={unaPorVez ? 'visually-hidden' : styles.tituloSeccion}
          >
            {texto}
          </Encabezado>
          {cuerpos[id]}
        </section>
      ))}
    </div>
  );
}

/**
 * Página de proyecto y avance (N-203, decisión 23): la «ficha de producto» de un proyecto en una sola ruta
 * (/proyectos/:id). Cabecera con el estado, el colectivo y su ubicación, el avance y los enlaces al repositorio y
 * al sitio; después Perfiles (cupo, estado de la búsqueda y «Postularme a ‹perfil›»), Equipo (quién ocupa cada
 * lugar, con «Persona anónima» para las anónimas, D7) y Avance y logros (LogroList, decisión 49). En escritorio se
 * ve todo con un índice de anclas; en el celular, una sección por vez con el hash en la URL (SectionNav).
 *
 * Datos: solo useProyecto (src/api/proyectos.js, N-200). Estados: cargando (Skeleton, con el <h1> desde el primer
 * dibujo; también mientras se averigua la sesión, que decide los botones y las notas), y sin datos los errores de
 * ErrorDePantalla: red o servidor (con «Reintentar»), sesión vencida (401), sin permiso (403), no existe (404;
 * también un id con forma inválida, que el backend responde con 400). Con datos, una recarga que falla va en un
 * aviso arriba del contenido, que sigue a la vista, y cada sección tiene su vacío.
 *
 * Los encabezados se escriben con el nivel que tienen en la app (el título es el <h1>). Dentro de una muestra de
 * /catalogo (MuestraDePantalla) bajan dos niveles solos, no se pone el título de la pestaña y la página de error no
 * se lleva el foco (convención de src/catalogo/enMuestra.js).
 *
 * Props
 * - `id` id del proyecto (de la ruta).
 */
export default function ProjectView({ id }) {
  const consulta = useProyecto(id);
  const { cargando: cargandoSesion } = useSesion();
  const { data: proyecto, isPending, isError, error, refetch, isFetching } = consulta;
  const cargando = isPending || cargandoSesion;
  const tituloRef = useRef(null);
  const focoDeLaCarga = useRef(false);

  // Si el foco estaba en el <h1> de la carga (lo pone ahí el Layout al navegar), pasa al <h1> del proyecto en el mismo
  // commit, antes de pintar: sin esto queda en <body>, porque el <h1> de la carga se desmonta (N-302).
  useLayoutEffect(() => {
    if (cargando || !focoDeLaCarga.current) return;
    focoDeLaCarga.current = false;
    const titulo = tituloRef.current;
    if (!titulo) return;
    if (!titulo.hasAttribute('tabindex')) titulo.setAttribute('tabindex', '-1');
    titulo.focus({ preventScroll: true });
  }, [cargando]);

  // Sin datos, el error reemplaza a la pantalla y pone su propio título de pestaña
  if (isError && !proyecto) {
    return (
      <ErrorDePantalla
        error={error}
        recurso="este proyecto"
        tratar400ComoNoExiste
        onReintentar={() => refetch()}
        reintentando={isFetching}
        noExiste={{
          descripcion: 'Puede que el colectivo lo haya eliminado o que el enlace esté incompleto.',
        }}
      />
    );
  }

  if (cargando) {
    return <Cargando focoAlSalir={focoDeLaCarga} />;
  }

  return (
    <>
      <TituloDePestana titulo={proyecto.titulo} />
      {isError ? (
        <div className={styles.avisoDeRecarga}>
          <Banner
            titulo="No pudimos actualizar el proyecto"
            onReintentar={() => refetch()}
            reintentando={isFetching}
          >
            <p>{error?.frase}</p>
          </Banner>
        </div>
      ) : null}
      <Contenido proyecto={proyecto} tituloRef={tituloRef} />
    </>
  );
}
