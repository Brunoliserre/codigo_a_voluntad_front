import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useContactoDeColaboradora } from '../../../api/colaboradoras.js';
import { usePostulacionesDelProyecto, useResolverPostulacion } from '../../../api/postulaciones.js';
import Encabezado from '../../../catalogo/Encabezado.jsx';
import Banner from '../../../components/Banner/Banner.jsx';
import Button from '../../../components/Button/Button.jsx';
import ConfirmDialog from '../../../components/ConfirmDialog/ConfirmDialog.jsx';
import CupoPerfil from '../../../components/CupoPerfil/CupoPerfil.jsx';
import EmptyState from '../../../components/EmptyState/EmptyState.jsx';
import PostulanteCard from '../../../components/PostulanteCard/PostulanteCard.jsx';
import Skeleton from '../../../components/Skeleton/Skeleton.jsx';
import useToast from '../../../components/Toast/useToast.js';
import { useNivelDeTitulo } from '../../../catalogo/enMuestra.js';
import { EstadoColaboracion as E, EstadoProyecto } from '../../../lib/enums.js';
import { FRASES } from '../../../lib/errores.js';
import ErrorDePantalla from '../../errores/ErrorDePantalla.jsx';
import TituloDePestana from '../../errores/TituloDePestana.jsx';
import CargaDelProyecto from '../CargaDelProyecto.jsx';
import AvisoDeContacto from '../contacto/AvisoDeContacto.jsx';
import {
  PESTANA_INICIAL,
  agruparPorPerfil,
  anuncioDePestana,
  avisoDeResolucion,
  cantidadesPorPestana,
  deLaPestana,
  motivoSinAceptar,
  numerarSinNombre,
  ocupadosEn,
  pendientesDe,
} from './listaDelProyecto.js';
import PestanasDeEstado from './PestanasDeEstado.jsx';
import styles from './Postulaciones.module.css';

const TITULO = 'Postulaciones recibidas';
const IR_A_MIS_PROYECTOS = [{ texto: 'Ir a Mis proyectos', href: '/mis-proyectos' }];

/**
 * Postulaciones recibidas (/mis-proyectos/:id/postulaciones, ficha tomas-postulaciones-recibidas.md): el colectivo
 * dueño acepta o rechaza las postulaciones de cada perfil, con el cupo siempre a la vista.
 *
 * - Un grupo por perfil con su cupo y las pestañas por estado con su cantidad (decisión 54). Cada perfil arranca en
 *   «Pendientes»; «Ver solo pendientes (N)» las vuelve a poner todas ahí. Ninguna va en la URL.
 * - Aceptar es directo, con toast; rechazar confirma con ConfirmDialog (decisión 12). Con la pestaña «Pendientes»,
 *   lo resuelto en esta visita queda en «Recién resueltas» (decisión 39) y el foco va al título de esa tarjeta.
 * - Las tarjetas son PostulanteCard tal cual (decisión 41); la aceptada muestra el contacto, y si no se puede traer
 *   falla solo ese bloque (decisión 53).
 * - Las postulaciones sin nombre se numeran por perfil al cargar y no se renumeran (decisiones 17, 27 y 34).
 * - Cargando, 404, otro colectivo y los errores de la carga del proyecto los resuelve CargaDelProyecto, como en las
 *   demás secciones de la gestión.
 *
 * @param {object} props
 * @param {boolean} [props.enfocar] Con false no mueve el foco (en /catalogo no hay que robárselo a la página).
 */
export default function ReceivedApplications({ enfocar = true }) {
  return (
    <CargaDelProyecto tituloMientrasCarga={TITULO} enfocar={enfocar}>
      {(proyecto) => <Postulaciones proyecto={proyecto} enfocar={enfocar} />}
    </CargaDelProyecto>
  );
}

function Postulaciones({ proyecto, enfocar }) {
  const lista = usePostulacionesDelProyecto(proyecto.id);
  const resolver = useResolverPostulacion(proyecto.id);
  const { mostrar } = useToast();
  const idBase = useId();
  const nivelDelVacio = useNivelDeTitulo(2);

  // Estado de la visita: nada va en la URL (decisión 54)
  const [pestanas, setPestanas] = useState({});
  const [recien, setRecien] = useState({});
  const [numeros, setNumeros] = useState(() => new Map());
  const [enCurso, setEnCurso] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [anuncio, setAnuncio] = useState('');
  const [rechazo, setRechazo] = useState(null);
  const titulos = useRef(new Map());
  // A qué tarjeta vuelve el foco al cerrar el diálogo de rechazo: el botón «Rechazar» ya no existe
  const rechazada = useRef(null);
  const focoPendiente = useRef(null);

  const postulaciones = lista.data ?? [];
  const activo = proyecto.estado !== EstadoProyecto.FINALIZADO;

  // La numeración se fija al cargar: solo se suman números para las que llegan nuevas sin nombre
  if (postulaciones.some((p) => !p.colaboradora && !numeros.has(p.id))) {
    setNumeros(numerarSinNombre(postulaciones, numeros));
  }

  // El foco va al título de la tarjeta recién resuelta, cuando ya se dibujó en su lugar nuevo
  useEffect(() => {
    const id = focoPendiente.current;
    if (!id) return;
    focoPendiente.current = null;
    if (enfocar) titulos.current.get(id)?.focus();
  });

  if ([401, 403, 404].includes(lista.error?.status)) {
    return (
      <ErrorDePantalla
        error={lista.error}
        recurso="este proyecto"
        enfocar={enfocar}
        sinPermiso={{
          titulo: 'Este proyecto es de otro colectivo',
          descripcion: 'Solo su colectivo ve sus postulaciones.',
          acciones: IR_A_MIS_PROYECTOS,
        }}
        noExiste={{
          titulo: 'No encontramos este proyecto',
          descripcion: 'Puede que el enlace esté mal.',
          acciones: IR_A_MIS_PROYECTOS,
        }}
      />
    );
  }

  const pestanaDe = (perfilId) => pestanas[perfilId] ?? PESTANA_INICIAL;
  const recienDe = (perfilId) => recien[perfilId] ?? [];

  function cambiarPestana(perfil, clave, cantidad) {
    setPestanas((antes) => ({ ...antes, [perfil.id]: clave }));
    // Cambiar de pestaña a mano limpia «Recién resueltas» de ese perfil (decisión 39)
    setRecien((antes) => ({ ...antes, [perfil.id]: [] }));
    setAnuncio(anuncioDePestana(clave, cantidad, perfil.descripcion));
  }

  function verSoloPendientes() {
    if (pendientesDe(postulaciones) === 0) return;
    setPestanas({});
    setAnuncio('Mostrando solo pendientes en todos los perfiles');
  }

  function marcarResuelta(postulacion) {
    const perfilId = postulacion.perfil?.id;
    setRecien((antes) => ({
      ...antes,
      [perfilId]: [
        ...(antes[perfilId] ?? []).filter((id) => id !== postulacion.id),
        postulacion.id,
      ],
    }));
    focoPendiente.current = postulacion.id;
  }

  async function aceptar(postulacion) {
    setAviso(null);
    setEnCurso({ id: postulacion.id, accion: 'aceptar' });
    try {
      const resultado = await resolver.mutateAsync({
        postulacionId: postulacion.id,
        estado: E.ACEPTADA,
      });
      mostrar(
        avisoDeResolucion(
          E.ACEPTADA,
          { ...postulacion, colaboradora: resultado?.colaboradora ?? postulacion.colaboradora },
          numeros.get(postulacion.id)
        )
      );
      marcarResuelta(postulacion);
    } catch (error) {
      // La lista ya se volvió a pedir (useResolverPostulacion invalida al terminar): el aviso dice qué pasó
      setAviso(
        error?.sinRespuesta
          ? { titulo: FRASES.CORTE_AL_ENVIAR, recargar: true }
          : { titulo: error?.frase ?? FRASES.INESPERADO }
      );
    } finally {
      setEnCurso(null);
    }
  }

  async function rechazar() {
    const { postulacion } = rechazo;
    setEnCurso({ id: postulacion.id, accion: 'rechazar' });
    try {
      await resolver.mutateAsync({ postulacionId: postulacion.id, estado: E.RECHAZADA });
      mostrar(avisoDeResolucion(E.RECHAZADA, postulacion, numeros.get(postulacion.id)));
      marcarResuelta(postulacion);
    } catch (error) {
      setRechazo((antes) => ({
        ...antes,
        error: error?.frase ?? FRASES.INESPERADO,
        conflicto: error?.status === 409,
        corte: Boolean(error?.sinRespuesta),
      }));
      throw error;
    } finally {
      setEnCurso(null);
    }
  }

  // ConfirmDialog lee `focoAlCerrar.current` al cerrarse, no al dibujar
  const focoTrasRechazo = {
    get current() {
      return titulos.current.get(rechazada.current) ?? null;
    },
  };

  const totalPendientes = pendientesDe(postulaciones);
  const idNotaAtajo = `${idBase}-nota-atajo`;
  const grupos = agruparPorPerfil(proyecto.perfiles, postulaciones);
  const recargar = () => lista.refetch();

  return (
    <div className={styles.pantalla}>
      <TituloDePestana titulo={TITULO} />
      <Encabezado nivel={1} className={styles.titulo}>
        {TITULO}
      </Encabezado>
      <p className={styles.bajada}>
        Ves el nombre de cada persona, salvo que se haya postulado de forma anónima. El contacto,
        recién al aceptarla. Rechazar pide confirmación, porque no se puede deshacer.
      </p>

      {!activo && (
        <Banner tipo="aviso" anuncio="ninguno" titulo="Este proyecto está finalizado.">
          <p>Ya no se aceptan ni se rechazan postulaciones.</p>
        </Banner>
      )}

      {lista.isPending ? (
        <Skeleton etiqueta="Cargando las postulaciones…" forma="lista" cantidad={2} />
      ) : lista.error && !lista.data ? (
        <ErrorDePantalla
          error={lista.error}
          recurso="las postulaciones"
          onReintentar={recargar}
          reintentando={lista.isFetching}
          red={{ variante: 'banner', titulo: 'No pudimos cargar las postulaciones' }}
          enfocar={enfocar}
        />
      ) : postulaciones.length === 0 ? (
        <EmptyState
          nivel={nivelDelVacio}
          titulo="Todavía no hay postulaciones."
          descripcion="Cuando alguien se postule a un perfil, aparece acá."
        >
          <Button as={Link} to={`/mis-proyectos/${encodeURIComponent(proyecto.id)}/perfiles`}>
            Ver perfiles y búsquedas
          </Button>
        </EmptyState>
      ) : (
        <>
          <div className={styles.atajo}>
            <Button
              variante="contorno"
              aria-disabled={totalPendientes === 0 ? 'true' : undefined}
              aria-describedby={totalPendientes === 0 ? idNotaAtajo : undefined}
              onClick={verSoloPendientes}
            >
              Ver solo pendientes ({totalPendientes})
            </Button>
            {totalPendientes === 0 && (
              <p id={idNotaAtajo} className={styles.nota}>
                No hay postulaciones pendientes.
              </p>
            )}
          </div>
          <p className="visually-hidden" aria-live="polite">
            {anuncio}
          </p>

          {aviso && (
            <Banner
              key={aviso.titulo}
              titulo={aviso.titulo}
              anuncio="alerta"
              acciones={
                aviso.recargar ? (
                  <Button variante="contorno" tamano="chico" onClick={recargar}>
                    Volver a cargar la lista
                  </Button>
                ) : undefined
              }
            />
          )}

          {grupos.map(({ perfil, postulaciones: delPerfil }) => {
            const idPerfil = `${idBase}-${perfil.id}`;
            const idPanel = `${idPerfil}-panel`;
            const idPestana = (clave) => `${idPerfil}-${clave}`;
            const clave = pestanaDe(perfil.id);
            const recientes = clave === PESTANA_INICIAL ? recienDe(perfil.id) : [];
            const visibles = deLaPestana(delPerfil, clave).filter((p) => !recientes.includes(p.id));
            const resueltas = recientes
              .map((id) => delPerfil.find((p) => p.id === id))
              .filter(Boolean);
            const ocupados = ocupadosEn(delPerfil);
            const sinAceptar = motivoSinAceptar(perfil, ocupados);
            const cantidades = cantidadesPorPestana(delPerfil);
            const tarjeta = (postulacion, nivelTitulo) => (
              <li key={postulacion.id}>
                <Tarjeta
                  postulacion={postulacion}
                  numero={numeros.get(postulacion.id)}
                  activo={activo}
                  nivelTitulo={nivelTitulo}
                  tituloRef={(el) => titulos.current.set(postulacion.id, el)}
                  motivoSinAceptar={sinAceptar ?? undefined}
                  accionEnCurso={enCurso?.id === postulacion.id ? enCurso.accion : null}
                  onAceptar={
                    activo
                      ? (p) => {
                          if (!sinAceptar && !enCurso) aceptar(p);
                        }
                      : undefined
                  }
                  onRechazar={
                    activo
                      ? (p) => {
                          if (enCurso) return;
                          rechazada.current = p.id;
                          setRechazo({ postulacion: p });
                        }
                      : undefined
                  }
                  onRecargar={recargar}
                />
              </li>
            );
            return (
              <section key={perfil.id} className={styles.perfil} aria-labelledby={idPerfil}>
                <Encabezado nivel={2} id={idPerfil} tabIndex={-1} className={styles.subtitulo}>
                  {perfil.descripcion}
                </Encabezado>
                <CupoPerfil
                  ocupados={ocupados}
                  lugares={perfil.cupo}
                  recibePostulaciones={activo && perfil.aceptaPostulaciones !== false}
                />
                <PestanasDeEstado
                  perfil={perfil.descripcion}
                  cantidades={cantidades}
                  activa={clave}
                  idPanel={idPanel}
                  idPestana={idPestana}
                  onCambiar={(nueva) =>
                    cambiarPestana(perfil, nueva, deLaPestana(delPerfil, nueva).length)
                  }
                />
                <div
                  id={idPanel}
                  role="tabpanel"
                  aria-labelledby={idPestana(clave)}
                  className={styles.panel}
                >
                  {visibles.length > 0 ? (
                    <ul className={styles.lista}>{visibles.map((p) => tarjeta(p, 3))}</ul>
                  ) : (
                    <div className={styles.vacioDePestana}>
                      <p>No hay postulaciones en este estado.</p>
                      {clave !== 'TODAS' && (
                        <Button
                          variante="sutil"
                          tamano="chico"
                          onClick={() => cambiarPestana(perfil, 'TODAS', cantidades.TODAS)}
                        >
                          Ver todas
                        </Button>
                      )}
                    </div>
                  )}
                  {resueltas.length > 0 && (
                    <>
                      <Encabezado nivel={3} className={styles.subtituloChico}>
                        Recién resueltas
                      </Encabezado>
                      <ul className={styles.lista}>{resueltas.map((p) => tarjeta(p, 4))}</ul>
                    </>
                  )}
                </div>
              </section>
            );
          })}
        </>
      )}

      <ConfirmDialog
        abierto={Boolean(rechazo)}
        onAbiertoChange={(abierto) => {
          if (abierto) return;
          if (rechazo?.conflicto || rechazo?.corte) recargar();
          setRechazo(null);
        }}
        titulo="¿Rechazar esta postulación?"
        descripcion="No se puede deshacer: la persona no va a poder volver a postularse a este proyecto."
        textoCancelar={
          rechazo?.conflicto
            ? 'Volver a la lista'
            : rechazo?.corte
              ? 'Volver a cargar la lista'
              : 'No rechazar'
        }
        textoConfirmar="Rechazar postulación"
        textoConfirmando="Rechazando…"
        peligro
        onConfirmar={rechazar}
        error={rechazo?.error}
        sinConfirmar={Boolean(rechazo?.conflicto)}
        focoAlCerrar={focoTrasRechazo}
      />
    </div>
  );
}

/**
 * Una tarjeta de la lista: PostulanteCard tal cual y, si está aceptada en un proyecto activo, su contacto. Si el
 * contacto no se puede traer, falla solo ese bloque (decisión 53).
 */
function Tarjeta({ postulacion, activo, onRecargar, ...props }) {
  const conContacto =
    activo && postulacion.estado === E.ACEPTADA && Boolean(postulacion.colaboradora);
  const contacto = useContactoDeColaboradora(conContacto ? postulacion.colaboradora.id : null);
  return (
    <div className={styles.tarjeta}>
      <PostulanteCard postulacion={postulacion} contacto={contacto.data} {...props} />
      {conContacto && contacto.error ? (
        <AvisoDeContacto
          error={contacto.error}
          onReintentar={() => contacto.refetch()}
          reintentando={contacto.isFetching}
          onRecargar={onRecargar}
          textoRecargar="Volver a cargar la lista"
        />
      ) : null}
    </div>
  );
}
