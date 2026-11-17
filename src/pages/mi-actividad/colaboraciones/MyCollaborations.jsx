import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useColaboracionesPropias, useDarseDeBaja } from '../../../api/postulaciones.js';
import Encabezado from '../../../catalogo/Encabezado.jsx';
import { useNivelDeTitulo } from '../../../catalogo/enMuestra.js';
import Button from '../../../components/Button/Button.jsx';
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
import { tipoDeError } from '../../errores/tipoDeError.js';
import { porLlegada } from '../../mis-proyectos/postulaciones/listaDelProyecto.js';
import styles from '../../mis-proyectos/postulaciones/Postulaciones.module.css';

const TITULO = 'Mis colaboraciones';

/** Quién terminó la colaboración y cuándo (ficha de equipo y bajas, «Con datos (persona)»). */
function comoTermino({ bajaPor, fechaFin }) {
  const cuando = fechaFin ? ` el ${fechaCorta(fechaFin)}` : '';
  if (bajaPor === OrigenBaja.COLABORADORA) return `Dada de baja por vos${cuando}`;
  if (bajaPor === OrigenBaja.COLECTIVO) return `Dada de baja por el colectivo${cuando}`;
  return `Terminó al finalizar el proyecto${fechaFin ? `, el ${fechaCorta(fechaFin)}` : ''}`;
}

/**
 * Mis colaboraciones (/mi-actividad/colaboraciones, ficha tomas-equipo-y-bajas.md): los proyectos de los que la
 * persona es o fue parte, y la baja con confirmación.
 *
 * - Pide todas sus postulaciones (useColaboracionesPropias) y se queda con las ACEPTADA (en el equipo) y las
 *   FINALIZADA (terminadas, con quién dio la baja y cuándo).
 * - La baja usa el mismo diálogo que el colectivo en Equipo y contactos (DialogoDeBaja), con sus textos. Al
 *   confirmar, el proyecto pasa a las terminadas, sale el toast y el foco va al título de esa tarjeta.
 * - Un proyecto ya finalizado no tiene botón: lo dice una nota.
 * - Cargando, vacío (camino a Explorar), error de red (aviso con «Reintentar»), y 401, 403 y 404 que reemplazan la
 *   pantalla, como en Mis postulaciones.
 *
 * @param {object} props
 * @param {boolean} [props.enfocar] Con false no mueve el foco (en /catalogo no hay que robárselo a la página).
 */
export default function MyCollaborations({ enfocar = true }) {
  const lista = useColaboracionesPropias();
  const darseDeBaja = useDarseDeBaja();
  const { mostrar } = useToast();
  const nivelDelVacio = useNivelDeTitulo(2);
  const [baja, setBaja] = useState(null);
  const titulos = useRef(new Map());
  const focoPendiente = useRef(null);
  const idTerminadas = useId();

  // Después de la baja, el foco va al título de la tarjeta, ya en las terminadas
  useEffect(() => {
    const id = focoPendiente.current;
    if (!id || !titulos.current.get(id)) return;
    focoPendiente.current = null;
    if (enfocar) titulos.current.get(id).focus();
  });

  if (lista.error && tipoDeError(lista.error) !== 'red') {
    return <ErrorDePantalla error={lista.error} recurso="tus colaboraciones" enfocar={enfocar} />;
  }

  const todas = lista.data ?? [];
  const enElEquipo = porLlegada(todas.filter((c) => c.estado === E.ACEPTADA));
  const terminadas = porLlegada(todas.filter((c) => c.estado === E.FINALIZADA));

  async function confirmarBaja(motivo) {
    const { colaboracion } = baja;
    await darseDeBaja.mutateAsync({
      postulacionId: colaboracion.id,
      proyectoId: colaboracion.proyecto.id,
      motivo,
    });
    mostrar(`Te diste de baja de «${colaboracion.proyecto.titulo}».`);
    focoPendiente.current = colaboracion.id;
  }

  const tarjeta = (colaboracion, nivel) => {
    const { proyecto, perfil, estado, bajaPor } = colaboracion;
    const activa = estado === E.ACEPTADA;
    const finalizado = proyecto.estado === EstadoProyecto.FINALIZADO;
    return (
      <li key={colaboracion.id}>
        <article className={styles.perfil} aria-labelledby={`${idTerminadas}-${colaboracion.id}`}>
          <Encabezado
            nivel={nivel}
            id={`${idTerminadas}-${colaboracion.id}`}
            tabIndex={-1}
            ref={(el) => titulos.current.set(colaboracion.id, el)}
            className={styles.subtitulo}
          >
            <Link
              to={`/proyectos/${encodeURIComponent(proyecto.id)}`}
              className={styles.enlaceDeTitulo}
            >
              {proyecto.titulo}
            </Link>
          </Encabezado>
          <p className={styles.atajo}>
            <StatusPill
              texto={rotuloDeColaboracion(estado, bajaPor)}
              tono={tonoDeColaboracion(estado, bajaPor)}
            />
            <span className={styles.nota}>{perfil?.descripcion}</span>
          </p>
          {activa ? (
            <>
              {colaboracion.fechaInicio && (
                <p className={styles.nota}>
                  En el equipo desde el {fechaCorta(colaboracion.fechaInicio)}
                </p>
              )}
              {finalizado ? (
                <p className={styles.nota}>
                  El proyecto está finalizado: la colaboración ya terminó.
                </p>
              ) : (
                <div>
                  <Button
                    variante="peligro"
                    tamano="chico"
                    onClick={() => setBaja({ colaboracion })}
                  >
                    Dar de baja mi colaboración en {proyecto.titulo}
                  </Button>
                </div>
              )}
            </>
          ) : (
            <>
              <p className={styles.nota}>{comoTermino(colaboracion)}</p>
              {colaboracion.motivoBaja && bajaPor === OrigenBaja.COLECTIVO ? (
                <p className={styles.nota}>Motivo: {colaboracion.motivoBaja}</p>
              ) : null}
            </>
          )}
        </article>
      </li>
    );
  };

  return (
    <div className={styles.pantalla}>
      <TituloDePestana titulo={TITULO} />
      <Encabezado nivel={1} className={styles.titulo}>
        {TITULO}
      </Encabezado>
      <p className={styles.bajada}>
        Los proyectos de los que sos o fuiste parte. Darte de baja es permanente.
      </p>

      {lista.isPending ? (
        <Skeleton etiqueta="Cargando tus colaboraciones…" forma="lista" cantidad={2} />
      ) : lista.error && !lista.data ? (
        <ErrorDePantalla
          error={lista.error}
          recurso="tus colaboraciones"
          onReintentar={() => lista.refetch()}
          reintentando={lista.isFetching}
          red={{ variante: 'banner', titulo: 'No pudimos cargar tus colaboraciones' }}
          enfocar={enfocar}
        />
      ) : enElEquipo.length === 0 && terminadas.length === 0 ? (
        <EmptyState
          nivel={nivelDelVacio}
          titulo="Todavía no formás parte de ningún equipo."
          descripcion="Cuando un colectivo acepte tu postulación, el proyecto aparece acá."
        >
          <Button as={Link} to="/proyectos">
            Explorar proyectos
          </Button>
        </EmptyState>
      ) : (
        <>
          {enElEquipo.length > 0 && (
            <ul className={styles.lista}>{enElEquipo.map((c) => tarjeta(c, 2))}</ul>
          )}
          {terminadas.length > 0 && (
            <section className={styles.panel} aria-labelledby={idTerminadas}>
              <Encabezado nivel={2} id={idTerminadas} className={styles.subtitulo}>
                Terminadas
              </Encabezado>
              <ul className={styles.lista}>{terminadas.map((c) => tarjeta(c, 3))}</ul>
            </section>
          )}
        </>
      )}

      <DialogoDeBaja
        abierto={Boolean(baja)}
        onCerrar={({ recargar }) => {
          if (recargar) lista.refetch();
          setBaja(null);
        }}
        onConfirmar={confirmarBaja}
        titulo={
          baja ? `¿Dar de baja tu colaboración en «${baja.colaboracion.proyecto.titulo}»?` : ''
        }
        descripcion="Es permanente: dejás el equipo, el colectivo deja de ver tu contacto y no vas a poder volver a postularte a este proyecto. Si tenés otras postulaciones pendientes en este proyecto, también se retiran."
        ayudaMotivo="Lo lee el colectivo. No se publica."
        textoCancelar="Seguir en el equipo"
        textoConfirmar="Dar de baja mi colaboración"
        textoConfirmando="Dando de baja…"
        textoRecargar="Volver a cargar tus colaboraciones"
        focoAlCerrar={{
          get current() {
            return titulos.current.get(focoPendiente.current) ?? null;
          },
        }}
      />
    </div>
  );
}
