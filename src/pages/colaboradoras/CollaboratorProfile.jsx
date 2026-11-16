import { useId } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useColaboradora } from '../../api/colaboradoras.js';
import { useProyectosDelColectivo } from '../../api/proyectos.js';
import Encabezado from '../../catalogo/Encabezado.jsx';
import Banner from '../../components/Banner/Banner.jsx';
import Breadcrumbs from '../../components/Breadcrumbs/Breadcrumbs.jsx';
import Button from '../../components/Button/Button.jsx';
import { textoPronombres } from '../../components/PersonaCard/persona.js';
import SkillList from '../../components/SkillList/SkillList.jsx';
import Skeleton from '../../components/Skeleton/Skeleton.jsx';
import { enlaceDeCuenta } from '../../lib/cuentasExternas.js';
import useSesion from '../../sesion/useSesion.js';
import ErrorDePantalla from '../errores/ErrorDePantalla.jsx';
import TituloDePestana from '../errores/TituloDePestana.jsx';
import { FILTROS_PROYECTOS_ACTIVOS } from './filtrosDeBuscarPersonas.js';
import { ordenarParticipaciones, textoDeParticipacion } from './participaciones.js';
import styles from './CollaboratorProfile.module.css';

const TITULO_CARGANDO = 'Cargando el perfil';

/**
 * Perfil público de una persona (N-115, ficha bruno-buscar-colaboradoras.md): el patrón «ficha del vendedor». Quién
 * es, qué sabe hacer, dónde participó y un solo botón principal, «Escribirle a ‹nombre›».
 *
 * - Un <h1> con el nombre (los pronombres debajo) y un <h2> por sección: Presentación, Habilidades, Cuentas (solo si
 *   tiene alguna) y Dónde participó.
 * - Cuentas: GitHub y GitLab como enlace armado con el usuario (src/lib/cuentasExternas.js, decisión 30).
 * - Dónde participó (decisión 46): lista simple, actuales primero y después las pasadas, sin cantidades ni píldoras.
 *   El backend ya excluye las anónimas.
 * - «Escribirle a ‹nombre›» queda con aria-disabled y la nota enlazada si la persona no recibe mensajes o si el
 *   colectivo no tiene un proyecto activo (con «Nuevo proyecto»). Mientras se sabe si hay proyectos activos, o si
 *   ese pedido falla, no se bloquea: el backend valida al enviar.
 * - Errores con ErrorDePantalla: un id que no existe (o mal formado) es la 404 «No encontramos a esta persona» con
 *   «Volver a Buscar personas»; la red caída, «No pudimos cargar este perfil» con «Reintentar». Si ya había datos y
 *   falla una recarga, se sigue mostrando el perfil con un aviso arriba.
 *
 * `id` sale de la ruta (/colaboradoras/:id); en /catalogo, del `patron` de MuestraDePantalla.
 */
export default function CollaboratorProfile() {
  const { id } = useParams();
  const consulta = useColaboradora(id);
  const { usuario } = useSesion();
  const proyectosActivos = useProyectosDelColectivo(
    usuario?.colectivoId,
    FILTROS_PROYECTOS_ACTIVOS
  );
  const { data: persona, isPending, isError, error, refetch, isFetching } = consulta;

  if (isError && !persona) {
    return (
      <ErrorDePantalla
        error={error}
        recurso="este perfil"
        tratar400ComoNoExiste
        onReintentar={() => refetch()}
        reintentando={isFetching}
        noExiste={{
          titulo: 'No encontramos a esta persona',
          descripcion: 'Puede que haya dado de baja su cuenta o que el enlace esté incompleto.',
          acciones: [{ texto: 'Volver a Buscar personas', href: '/colaboradoras' }],
        }}
      />
    );
  }

  if (isPending) {
    return (
      <>
        <TituloDePestana titulo={TITULO_CARGANDO} />
        <div className={styles.pagina}>
          <Encabezado nivel={1} className="visually-hidden">
            {TITULO_CARGANDO}
          </Encabezado>
          <Skeleton cargando etiqueta={`${TITULO_CARGANDO}…`} forma="lineas" cantidad={2} />
          <Skeleton cargando etiqueta={`${TITULO_CARGANDO}…`} forma="tarjeta" cantidad={3} />
        </div>
      </>
    );
  }

  const sinProyectoActivo = proyectosActivos.isSuccess && proyectosActivos.data.total === 0;

  return (
    <>
      <TituloDePestana titulo={persona.nombreVisible} />
      <Perfil
        persona={persona}
        sinProyectoActivo={sinProyectoActivo}
        avisoDeRecarga={
          isError ? (
            <Banner
              titulo="No pudimos actualizar este perfil"
              onReintentar={() => refetch()}
              reintentando={isFetching}
            >
              <p>{error?.frase}</p>
            </Banner>
          ) : null
        }
      />
    </>
  );
}

function Perfil({ persona, sinProyectoActivo, avisoDeRecarga }) {
  const idBase = useId();
  const idMotivo = `${idBase}-motivo`;
  const nombre = persona.nombreVisible;
  const pronombres = textoPronombres(persona.pronombres);
  const presentacion = persona.presentacion?.trim();
  const cuentas = [
    enlaceDeCuenta('GITHUB', persona.cuentaGithub),
    enlaceDeCuenta('GITLAB', persona.cuentaGitlab),
  ].filter(Boolean);
  const participaciones = ordenarParticipaciones(persona.colaboraciones);
  const noRecibeMensajes = !persona.aceptaMensajesInternos;
  const bloqueado = noRecibeMensajes || sinProyectoActivo;

  return (
    <article className={styles.pagina} aria-labelledby={`${idBase}-nombre`}>
      {avisoDeRecarga}
      <Breadcrumbs items={[{ texto: 'Personas', href: '/colaboradoras' }, { texto: nombre }]} />

      <header className={styles.cabeza}>
        <Encabezado nivel={1} id={`${idBase}-nombre`} className={styles.titulo}>
          {nombre}
        </Encabezado>
        {pronombres ? <p className={styles.pronombres}>{pronombres}</p> : null}

        <div className={styles.accion}>
          {bloqueado ? (
            <>
              <Button variante="principal" aria-disabled="true" aria-describedby={idMotivo}>
                Escribirle a {nombre}
              </Button>
              <p id={idMotivo} className={styles.nota}>
                {noRecibeMensajes ? (
                  `${nombre} no recibe mensajes por la plataforma.`
                ) : (
                  <>
                    Para escribirle necesitás un proyecto activo: el mensaje sale desde uno de tus
                    proyectos. <Link to="/mis-proyectos/nuevo">Nuevo proyecto</Link>
                  </>
                )}
              </p>
            </>
          ) : (
            <Button as={Link} to={`/colaboradoras/${persona.id}/mensaje`} variante="principal">
              Escribirle a {nombre}
            </Button>
          )}
        </div>
      </header>

      <Seccion titulo="Presentación">
        {presentacion ? (
          <p className={styles.presentacion}>{presentacion}</p>
        ) : (
          <p className={styles.vacio}>Todavía no escribió una presentación.</p>
        )}
      </Seccion>

      <Seccion titulo="Habilidades">
        {persona.habilidades?.length ? (
          <SkillList
            nombre={`Habilidades de ${nombre}`}
            habilidades={persona.habilidades}
            tamano="normal"
          />
        ) : (
          <p className={styles.vacio}>Todavía no cargó habilidades.</p>
        )}
      </Seccion>

      {cuentas.length ? (
        <Seccion titulo="Cuentas">
          <ul className={styles.cuentas}>
            {cuentas.map((cuenta) => (
              <li key={cuenta.nombre}>
                {cuenta.nombre}:{' '}
                {cuenta.href ? (
                  <a href={cuenta.href} rel="noopener noreferrer">
                    {cuenta.usuario}
                    <span className="visually-hidden">
                      {' '}
                      (perfil de {cuenta.nombre} de {nombre}, abre otro sitio)
                    </span>
                  </a>
                ) : (
                  cuenta.usuario
                )}
              </li>
            ))}
          </ul>
        </Seccion>
      ) : null}

      <Seccion titulo="Dónde participó">
        {participaciones.length ? (
          <ul className={styles.participaciones}>
            {participaciones.map((participacion) => (
              <li key={participacion.id ?? participacion.proyectoId}>
                <Link to={`/proyectos/${participacion.proyectoId}`}>
                  {participacion.proyectoTitulo}
                </Link>
                <span className={styles.detalle}>{textoDeParticipacion(participacion)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.vacio}>Todavía no participó en proyectos de Código a Voluntad.</p>
        )}
      </Seccion>
    </article>
  );
}

function Seccion({ titulo, children }) {
  const id = useId();
  return (
    <section className={styles.seccion} aria-labelledby={id}>
      <Encabezado nivel={2} id={id} className={styles.subtitulo}>
        {titulo}
      </Encabezado>
      {children}
    </section>
  );
}
