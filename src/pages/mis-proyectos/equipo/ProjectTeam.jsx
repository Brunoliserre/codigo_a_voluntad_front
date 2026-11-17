import { useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { usePostulacionesDelProyecto, useResolverPostulacion } from '../../../api/postulaciones.js';
import Encabezado from '../../../catalogo/Encabezado.jsx';
import { useNivelDeTitulo } from '../../../catalogo/enMuestra.js';
import Banner from '../../../components/Banner/Banner.jsx';
import Button from '../../../components/Button/Button.jsx';
import CupoPerfil from '../../../components/CupoPerfil/CupoPerfil.jsx';
import Disclosure from '../../../components/Disclosure/Disclosure.jsx';
import EmptyState from '../../../components/EmptyState/EmptyState.jsx';
import Skeleton from '../../../components/Skeleton/Skeleton.jsx';
import StatusPill from '../../../components/StatusPill/StatusPill.jsx';
import useToast from '../../../components/Toast/useToast.js';
import {
  EstadoColaboracion as E,
  EstadoProyecto,
  OrigenBaja,
  rotuloDeColaboracion,
  tonoDeColaboracion,
} from '../../../lib/enums.js';
import { fechaCorta } from '../../../lib/formato.js';
import DialogoDeBaja from '../../bajas/DialogoDeBaja.jsx';
import ErrorDePantalla from '../../errores/ErrorDePantalla.jsx';
import TituloDePestana from '../../errores/TituloDePestana.jsx';
import CargaDelProyecto from '../CargaDelProyecto.jsx';
import BloqueDeContacto from '../contacto/BloqueDeContacto.jsx';
import {
  agruparPorPerfil,
  nombreDe,
  numerarSinNombre,
  ocupadosEn,
  porLlegada,
} from '../postulaciones/listaDelProyecto.js';
import styles from '../postulaciones/Postulaciones.module.css';

const TITULO = 'Equipo y contactos';
const IR_A_MIS_PROYECTOS = [{ texto: 'Ir a Mis proyectos', href: '/mis-proyectos' }];

const QUIEN_DIO_LA_BAJA = {
  [OrigenBaja.COLECTIVO]: 'La desasoció tu colectivo',
  [OrigenBaja.COLABORADORA]: 'Se dio de baja',
  [OrigenBaja.CIERRE_DEL_PROYECTO]: 'Terminó al finalizar el proyecto',
};

/**
 * Equipo y contactos (/mis-proyectos/:id/equipo, ficha tomas-equipo-y-bajas.md): quién ocupa cada perfil, con su
 * contacto para coordinar, y la baja (desasociar) con confirmación.
 *
 * Reusa lo de Postulaciones recibidas: la misma lista (usePostulacionesDelProyecto) agrupada por perfil con el mismo
 * cupo (listaDelProyecto.js), la misma mutación (useResolverPostulacion, con FINALIZADA) y los mismos estilos.
 *
 * - El equipo son las ACEPTADA; «Participaron», las FINALIZADA, dentro de un Disclosure cerrado (decisión 55).
 * - El contacto de cada integrante es BloqueDeContacto; si falla, falla solo ese bloque (decisión 53).
 * - Desasociar abre el diálogo de baja (DialogoDeBaja, el mismo de Mis colaboraciones), con el motivo opcional
 *   detrás de «Agregar un motivo» (decisión 56). Al confirmar, el foco va al título del perfil, que ya muestra el
 *   cupo actualizado, y el toast lo confirma.
 * - Proyecto finalizado: el Banner, sin equipo vacío y con «Participaron» a la vista.
 *
 * @param {object} props
 * @param {boolean} [props.enfocar] Con false no mueve el foco (en /catalogo no hay que robárselo a la página).
 */
export default function ProjectTeam({ enfocar = true }) {
  return (
    <CargaDelProyecto tituloMientrasCarga={TITULO} enfocar={enfocar}>
      {(proyecto) => <Equipo proyecto={proyecto} enfocar={enfocar} />}
    </CargaDelProyecto>
  );
}

function Equipo({ proyecto, enfocar }) {
  const lista = usePostulacionesDelProyecto(proyecto.id);
  const resolver = useResolverPostulacion(proyecto.id);
  const { mostrar } = useToast();
  const idBase = useId();
  const nivelDelVacio = useNivelDeTitulo(2);
  const [baja, setBaja] = useState(null);
  const titulosDePerfil = useRef(new Map());
  // Adónde va el foco al cerrar el diálogo después de desasociar: el título del perfil (decisión 55)
  const perfilDeLaBaja = useRef(null);

  const activo = proyecto.estado !== EstadoProyecto.FINALIZADO;
  const postulaciones = lista.data ?? [];
  const recargar = () => lista.refetch();

  if ([401, 403, 404].includes(lista.error?.status)) {
    return (
      <ErrorDePantalla
        error={lista.error}
        recurso="este proyecto"
        enfocar={enfocar}
        sinPermiso={{
          titulo: 'Este proyecto es de otro colectivo',
          descripcion: 'Solo su colectivo ve su equipo.',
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

  const numeros = numerarSinNombre(postulaciones);
  const enElEquipo = postulaciones.filter((p) => p.estado === E.ACEPTADA);
  const participaron = porLlegada(postulaciones.filter((p) => p.estado === E.FINALIZADA));
  const grupos = agruparPorPerfil(proyecto.perfiles, enElEquipo);

  async function desasociar(motivo) {
    const { postulacion, nombre } = baja;
    await resolver.mutateAsync({ postulacionId: postulacion.id, estado: E.FINALIZADA, motivo });
    mostrar(`Desasociaste a ${nombre} de «${proyecto.titulo}».`);
  }

  const focoTrasLaBaja = {
    get current() {
      return titulosDePerfil.current.get(perfilDeLaBaja.current) ?? null;
    },
  };

  return (
    <div className={styles.pantalla}>
      <TituloDePestana titulo={TITULO} />
      <Encabezado nivel={1} className={styles.titulo}>
        {TITULO}
      </Encabezado>
      <p className={styles.bajada}>
        Quién ocupa cada perfil y su contacto para coordinar. El contacto se ve mientras la persona
        está en el equipo y el proyecto sigue activo.
      </p>

      {!activo && (
        <Banner tipo="aviso" anuncio="ninguno" titulo="Este proyecto está finalizado.">
          <p>El equipo terminó y ya no se ve el contacto.</p>
        </Banner>
      )}

      {lista.isPending ? (
        <Skeleton etiqueta="Cargando el equipo…" forma="lista" cantidad={2} />
      ) : lista.error && !lista.data ? (
        <ErrorDePantalla
          error={lista.error}
          recurso="el equipo"
          onReintentar={recargar}
          reintentando={lista.isFetching}
          red={{ variante: 'banner', titulo: 'No pudimos cargar el equipo' }}
          enfocar={enfocar}
        />
      ) : (
        <>
          {grupos.map(({ perfil, postulaciones: integrantes }) => {
            const idPerfil = `${idBase}-${perfil.id}`;
            return (
              <section key={perfil.id} className={styles.perfil} aria-labelledby={idPerfil}>
                <Encabezado
                  nivel={2}
                  id={idPerfil}
                  tabIndex={-1}
                  ref={(el) => titulosDePerfil.current.set(perfil.id, el)}
                  className={styles.subtitulo}
                >
                  {perfil.descripcion}
                </Encabezado>
                <CupoPerfil
                  ocupados={ocupadosEn(integrantes)}
                  lugares={perfil.cupo}
                  recibePostulaciones={activo && perfil.aceptaPostulaciones !== false}
                />
                {integrantes.length === 0 ? (
                  <p className={styles.nota}>Todavía nadie ocupa este perfil.</p>
                ) : (
                  <ul className={styles.lista}>
                    {integrantes.map((integrante) => {
                      const nombre = nombreDe(integrante, numeros.get(integrante.id), {
                        conArticulo: false,
                      });
                      return (
                        <li key={integrante.id}>
                          <Integrante
                            integrante={integrante}
                            nombre={nombre}
                            activo={activo}
                            onRecargar={recargar}
                            onDesasociar={() => {
                              perfilDeLaBaja.current = perfil.id;
                              setBaja({ postulacion: integrante, nombre });
                            }}
                          />
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            );
          })}

          {activo && enElEquipo.length === 0 && (
            <EmptyState
              nivel={nivelDelVacio}
              titulo="Todavía no hay nadie en el equipo."
              descripcion="Cuando aceptes una postulación, la persona aparece acá con su contacto."
            >
              <Button
                as={Link}
                to={`/mis-proyectos/${encodeURIComponent(proyecto.id)}/postulaciones`}
              >
                Ver postulaciones
              </Button>
            </EmptyState>
          )}

          {participaron.length > 0 && (
            <section className={styles.panel} aria-labelledby={`${idBase}-participaron`}>
              <Encabezado nivel={2} id={`${idBase}-participaron`} className={styles.subtitulo}>
                Participaron
              </Encabezado>
              <Disclosure titulo={`Ver quiénes participaron (${participaron.length})`}>
                <ul className={styles.lista}>
                  {participaron.map((p) => (
                    <li key={p.id}>
                      <Participacion
                        participacion={p}
                        nombre={nombreDe(p, numeros.get(p.id), { conArticulo: false })}
                      />
                    </li>
                  ))}
                </ul>
              </Disclosure>
            </section>
          )}
        </>
      )}

      <DialogoDeBaja
        abierto={Boolean(baja)}
        onCerrar={({ recargar: hayQueRecargar }) => {
          if (hayQueRecargar) recargar();
          setBaja(null);
        }}
        onConfirmar={desasociar}
        titulo={baja ? `¿Desasociar a ${baja.nombre} de «${proyecto.titulo}»?` : ''}
        descripcion="Es permanente: deja el equipo, dejás de ver su contacto y no va a poder volver a postularse a este proyecto. Si tiene otras postulaciones pendientes en este proyecto, también se cierran."
        ayudaMotivo="Lo lee la persona. No se publica."
        textoCancelar="Mantener en el equipo"
        textoConfirmar={baja ? `Desasociar a ${baja.nombre}` : 'Desasociar'}
        textoConfirmando="Desasociando…"
        textoRecargar="Volver a cargar el equipo"
        focoAlCerrar={focoTrasLaBaja}
      />
    </div>
  );
}

/** Una persona del equipo: nombre, desde cuándo, su contacto y la baja. */
function Integrante({ integrante, nombre, activo, onRecargar, onDesasociar }) {
  const idTitulo = useId();
  const colaboradora = integrante.colaboradora;
  return (
    <article className={styles.tarjeta} aria-labelledby={idTitulo}>
      <Encabezado nivel={3} id={idTitulo} className={styles.subtituloChico}>
        {colaboradora ? (
          <Link
            to={`/colaboradoras/${encodeURIComponent(colaboradora.id)}`}
            className={styles.enlaceDeTitulo}
          >
            {nombre}
          </Link>
        ) : (
          nombre
        )}
      </Encabezado>
      {integrante.fechaInicio && (
        <p className={styles.nota}>En el equipo desde el {fechaCorta(integrante.fechaInicio)}</p>
      )}
      {activo && colaboradora ? (
        <BloqueDeContacto
          colaboradoraId={colaboradora.id}
          nombre={nombre}
          onRecargar={onRecargar}
        />
      ) : null}
      {activo ? (
        <div>
          <Button variante="peligro" tamano="chico" onClick={onDesasociar}>
            Desasociar a {nombre}
          </Button>
        </div>
      ) : (
        <p className={styles.nota}>El proyecto está finalizado: la colaboración ya terminó.</p>
      )}
    </article>
  );
}

/** Alguien que participó: sin contacto ni botón (decisión 55). */
function Participacion({ participacion, nombre }) {
  const { estado, bajaPor, fechaFin, motivoBaja, perfil } = participacion;
  return (
    <article className={styles.tarjeta} aria-label={nombre}>
      <p className={styles.atajo}>
        <strong>{nombre}</strong>
        <StatusPill
          texto={rotuloDeColaboracion(estado, bajaPor)}
          tono={tonoDeColaboracion(estado, bajaPor)}
        />
      </p>
      <p className={styles.nota}>
        {perfil?.descripcion}
        {bajaPor ? ` · ${QUIEN_DIO_LA_BAJA[bajaPor] ?? 'Terminó'}` : ''}
        {fechaFin ? ` el ${fechaCorta(fechaFin)}` : ''}
      </p>
      {motivoBaja ? <p className={styles.nota}>Motivo: {motivoBaja}</p> : null}
    </article>
  );
}
