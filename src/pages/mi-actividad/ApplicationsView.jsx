import { useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Banner from '../../components/Banner/Banner.jsx';
import Button from '../../components/Button/Button.jsx';
import ConfirmDialog from '../../components/ConfirmDialog/ConfirmDialog.jsx';
import EmptyState from '../../components/EmptyState/EmptyState.jsx';
import ErrorPage from '../../components/ErrorPage/ErrorPage.jsx';
import Pagination from '../../components/Pagination/Pagination.jsx';
import Select from '../../components/Select/Select.jsx';
import Skeleton from '../../components/Skeleton/Skeleton.jsx';
import { ORDENES, opciones } from '../../lib/enums.js';
import { FRASES } from '../../lib/errores.js';
import { cantidadDe, textoTramo } from '../../lib/formato.js';
import ApplicationItem from './ApplicationItem.jsx';
import { pantallaDeError } from './pantallasDeError.js';
import { resumenDeEstados, tramoDe } from './postulaciones.js';
import styles from './ApplicationsView.module.css';

const SUSTANTIVO = ['postulación', 'postulaciones'];

/**
 * Mis postulaciones (N-205) como vista pura: recibe el dato ya pedido y dibuja cada estado. La página
 * (MyApplicationsPage) la conecta con usePostulacionesPropias, la URL y el retiro; /catalogo la dibuja con datos
 * de muestra y sin red.
 *
 * Estados: con datos, vacío (camino a Explorar), cargando (Skeleton), error de red o del servidor (Banner con
 * «Reintentar», con la lista a la vista si ya había una), sin sesión (401), sin permiso (403) y no existe (404): los
 * tres últimos reemplazan a la pantalla con ErrorPage.
 *
 * Los contadores («2 pendientes») y el tramo («Mostrando 1 a 10 de 12 postulaciones») salen del `sobre` que se
 * dibuja, nunca de otro pedido (U6). Con varias páginas, el resumen dice «En esta página» porque cuenta solo lo que
 * se ve: el backend no cuenta por estado.
 *
 * Retiro: «Retirar postulación» abre un ConfirmDialog (la opción segura tiene el foco inicial). Al confirmar se llama
 * a `onRetirar(postulacion)`, que devuelve una promesa: si se rechaza, el diálogo queda abierto y muestra la frase
 * del error. Si sale bien, el foco va al título de la postulación, que sigue en la lista con su estado nuevo.
 *
 * Props
 * - `sobre`      el sobre paginado `{ resultados, pagina, limite, total, totalPaginas }`, o undefined si no hay dato.
 * - `cargando`   primera carga: muestra el Skeleton debajo del título.
 * - `actualizando` se está trayendo otra página o el otro orden con la anterior a la vista: la lista queda ocupada.
 * - `error`      ErrorDeApi (o parecido, con `status` y `frase`) o null.
 * - `onReintentar`, `reintentando` el botón del Banner.
 * - `orden`, `onOrdenChange(orden)` el desplegable de orden.
 * - `onRetirar(postulacion)` retira una PENDIENTE; devuelve una promesa.
 * - `nivel`      nivel del <h1> (1). La vista del catálogo usa uno mayor: ahí ya hay un <h1> y un <h2> por variante.
 * - `rutaIngreso` adónde lleva «Ingresar de nuevo» en la pantalla de sesión vencida.
 * - `enfocarError` si ErrorPage lleva el foco a su título al montarse (sí por defecto; el catálogo lo apaga).
 */
export default function ApplicationsView({
  sobre,
  cargando = false,
  actualizando = false,
  error = null,
  onReintentar,
  reintentando = false,
  orden = ORDENES.RECIENTES,
  onOrdenChange,
  onRetirar,
  nivel = 1,
  rutaIngreso,
  enfocarError = true,
}) {
  const idTituloLista = useId();
  const [abierto, setAbierto] = useState(false);
  const [objetivo, setObjetivo] = useState(null);
  const [errorDeRetiro, setErrorDeRetiro] = useState(null);
  const titulosRef = useRef(new Map());
  const focoAlCerrarRef = useRef(null);

  const pantalla = pantallaDeError(error);
  if (pantalla) {
    return (
      <ErrorPage
        tipo={pantalla.tipo}
        titulo={pantalla.titulo}
        descripcion={pantalla.descripcion}
        rutaIngreso={rutaIngreso}
        nivelTitulo={nivel}
        enfocar={enfocarError}
      />
    );
  }

  const Titulo = `h${Math.min(6, nivel)}`;
  const nivelLista = Math.min(6, nivel + 1);
  const TituloLista = `h${nivelLista}`;
  const hayDatos = Boolean(sobre);
  const variasPaginas = hayDatos && sobre.totalPaginas > 1;

  function registrarTitulo(id, elemento) {
    if (elemento) titulosRef.current.set(id, elemento);
    else titulosRef.current.delete(id);
  }

  function abrirRetiro(postulacion, evento) {
    // Safari no enfoca un botón al tocarlo: sin esto el diálogo no sabría a qué botón devolver el foco.
    evento?.currentTarget?.focus();
    focoAlCerrarRef.current = titulosRef.current.get(postulacion.id) ?? null;
    setObjetivo(postulacion);
    setErrorDeRetiro(null);
    setAbierto(true);
  }

  async function confirmarRetiro() {
    setErrorDeRetiro(null);
    try {
      await onRetirar(objetivo);
    } catch (falla) {
      setErrorDeRetiro(falla?.frase ?? FRASES.INESPERADO);
      throw falla;
    }
  }

  return (
    <div className={styles.pantalla}>
      <Titulo className={styles.titulo}>Mis postulaciones</Titulo>
      <p className={styles.bajada}>
        Acá ves cómo va cada postulación. Podés retirar una mientras esté pendiente.
      </p>

      {error && (
        <Banner
          titulo="No pudimos cargar tus postulaciones"
          onReintentar={onReintentar}
          reintentando={reintentando}
        >
          <p>{error.frase ?? FRASES.INESPERADO}</p>
        </Banner>
      )}

      {cargando && !hayDatos && (
        <Skeleton etiqueta="Cargando tus postulaciones…" forma="lista" cantidad={3} />
      )}

      {hayDatos && sobre.total === 0 && (
        <EmptyState
          nivel={nivelLista}
          titulo="Todavía no te postulaste a ningún proyecto"
          descripcion="Cuando te postules, vas a ver acá cómo va cada postulación."
        >
          <Button as={Link} variante="principal" to="/proyectos">
            Explorar proyectos
          </Button>
        </EmptyState>
      )}

      {hayDatos && sobre.total > 0 && (
        <section
          className={styles.lista}
          aria-labelledby={idTituloLista}
          aria-busy={actualizando ? 'true' : undefined}
        >
          <div className={styles.cabeceraLista}>
            <div className={styles.conteo}>
              <TituloLista id={idTituloLista} tabIndex={-1} className={styles.tituloLista}>
                {variasPaginas
                  ? textoTramo(tramoDe(sobre), ...SUSTANTIVO)
                  : cantidadDe(sobre.total, ...SUSTANTIVO)}
              </TituloLista>
              <p className={styles.resumen}>
                {variasPaginas && 'En esta página: '}
                {resumenDeEstados(sobre.resultados)}
              </p>
            </div>
            {sobre.total > 1 && (
              <Select
                etiqueta="Ordenar por"
                className={styles.orden}
                value={orden}
                onChange={(evento) => onOrdenChange?.(evento.target.value)}
                opciones={opciones(ORDENES)}
              />
            )}
          </div>

          <ul className={styles.postulaciones}>
            {sobre.resultados.map((postulacion) => (
              <li key={postulacion.id}>
                <ApplicationItem
                  postulacion={postulacion}
                  nivel={nivelLista + 1}
                  onRetirar={abrirRetiro}
                  registrarTitulo={registrarTitulo}
                />
              </li>
            ))}
          </ul>

          <Pagination total={sobre.totalPaginas} actual={sobre.pagina} idTitulo={idTituloLista} />
        </section>
      )}

      {objetivo && (
        <ConfirmDialog
          abierto={abierto}
          onAbiertoChange={(siguiente) => {
            setAbierto(siguiente);
            if (!siguiente) setErrorDeRetiro(null);
          }}
          titulo={`¿Retirar tu postulación a «${objetivo.proyecto.titulo}»?`}
          descripcion={`Tu postulación al perfil «${objetivo.perfil.descripcion}» queda cancelada y el colectivo ya no puede aceptarla. Si cambiás de idea, podés volver a postularte mientras el proyecto siga recibiendo postulaciones.`}
          textoConfirmar="Retirar postulación"
          textoConfirmando="Retirando postulación…"
          textoCancelar="Mantener postulación"
          peligro
          error={errorDeRetiro}
          focoAlCerrar={focoAlCerrarRef}
          onConfirmar={confirmarRetiro}
        />
      )}
    </div>
  );
}
