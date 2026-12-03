import { useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Encabezado from '../../catalogo/Encabezado.jsx';
import { useNivelDeTitulo } from '../../catalogo/enMuestra.js';
import Button from '../../components/Button/Button.jsx';
import ConfirmDialog from '../../components/ConfirmDialog/ConfirmDialog.jsx';
import EmptyState from '../../components/EmptyState/EmptyState.jsx';
import Pagination from '../../components/Pagination/Pagination.jsx';
import { tramoDe } from '../../components/Pagination/paginas.js';
import Select from '../../components/Select/Select.jsx';
import Skeleton from '../../components/Skeleton/Skeleton.jsx';
import { ORDENES, opciones } from '../../lib/enums.js';
import { FRASES } from '../../lib/errores.js';
import { cantidadDe, textoTramo } from '../../lib/formato.js';
import ErrorDePantalla from '../errores/ErrorDePantalla.jsx';
import { tipoDeError } from '../errores/tipoDeError.js';
import ApplicationItem from './ApplicationItem.jsx';
import { resumenDeEstados } from './postulaciones.js';
import styles from './ApplicationsView.module.css';

const SUSTANTIVO = ['postulación', 'postulaciones'];

/**
 * Mis postulaciones (N-205) como vista pura: recibe el dato ya pedido y dibuja cada estado. La página
 * (MyApplicationsPage) la conecta con usePostulacionesPropias, la URL y el retiro; /catalogo dibuja la página entera
 * en una muestra (MyApplicationsPage.catalogo.jsx).
 *
 * Estados: con datos, vacío (camino a Explorar), cargando (Skeleton), error de red o del servidor (aviso con
 * «Reintentar», con la lista a la vista si ya había una), sin sesión (401), sin permiso (403) y no existe (404): los
 * tres últimos reemplazan a la pantalla. Todos los errores van por ErrorDePantalla (src/pages/errores), que pone
 * el título de la pestaña de los que reemplazan la pantalla y, para el 401, vuelve a la ruta actual con su query.
 *
 * Los contadores («2 pendientes») y el tramo («Mostrando 1 a 10 de 12 postulaciones») salen del `sobre` que se
 * dibuja, nunca de otro pedido (U6). Con varias páginas, el resumen dice «En esta página» porque cuenta solo lo que
 * se ve: el backend no cuenta por estado.
 *
 * Retiro: «Retirar postulación» abre un ConfirmDialog (la opción segura tiene el foco inicial). Al confirmar se llama
 * a `onRetirar(postulacion)`, que devuelve una promesa: si se rechaza, el diálogo queda abierto y muestra la frase
 * del error. Si sale bien, el foco va al título de la postulación, que sigue en la lista con su estado nuevo.
 *
 * Encabezados: el <h1> de la pantalla, el <h2> de la lista y el <h3> de cada tarjeta se escriben con el nivel que
 * tienen en la app. Dentro de <MuestraDePantalla> de /catalogo bajan solos (src/catalogo/enMuestra.js) y la página de
 * error no mueve el foco al montarse.
 *
 * Props
 * - `sobre`      el sobre paginado `{ resultados, pagina, limite, total, totalPaginas }`, o undefined si no hay dato.
 * - `cargando`   primera carga: muestra el Skeleton debajo del título.
 * - `actualizando` se está trayendo otra página o el otro orden con la anterior a la vista: la lista queda ocupada.
 * - `error`      ErrorDeApi (o parecido, con `status` y `frase`) o null.
 * - `onReintentar`, `reintentando` el botón del Banner.
 * - `orden`, `onOrdenChange(orden)` el desplegable de orden.
 * - `onRetirar(postulacion)` retira una PENDIENTE; devuelve una promesa.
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
}) {
  const nivelLista = useNivelDeTitulo(2);
  const idTituloLista = useId();
  const [abierto, setAbierto] = useState(false);
  const [objetivo, setObjetivo] = useState(null);
  const [errorDeRetiro, setErrorDeRetiro] = useState(null);
  const titulosRef = useRef(new Map());
  const focoAlCerrarRef = useRef(null);

  const errorDePantalla = error ? (
    <ErrorDePantalla
      error={error}
      recurso="tus postulaciones"
      onReintentar={onReintentar}
      reintentando={reintentando}
      sinPermiso={{
        tituloPestana: 'No tenés permiso para ver tus postulaciones',
        descripcion:
          'Tu cuenta no tiene acceso a esta página. Si creés que es un error, ingresá con otra cuenta o volvé al inicio.',
      }}
      noExiste={{
        descripcion:
          'Puede que tu cuenta ya no exista. Podés volver al inicio o explorar proyectos.',
      }}
      red={{ variante: 'banner' }}
    />
  ) : null;
  // 401, 403 y 404: la página de error en lugar de la pantalla
  if (error && tipoDeError(error) !== 'red') return errorDePantalla;

  const hayDatos = Boolean(sobre);
  // Un sobre sin resultados en esta página (aunque `total` diga otra cosa) es el vacío, no una lista vacía
  const sinResultados = hayDatos && (sobre.total === 0 || !sobre.resultados?.length);
  const variasPaginas = hayDatos && sobre.totalPaginas > 1;
  const tramo = tramoDe(sobre);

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
      <Encabezado nivel={1} className={styles.titulo}>
        Mis postulaciones
      </Encabezado>
      <p className={styles.bajada}>
        Acá ves cómo va cada postulación. Podés retirar una mientras esté pendiente.
      </p>

      {errorDePantalla}

      {cargando && !hayDatos && (
        <Skeleton etiqueta="Cargando tus postulaciones…" forma="lista" cantidad={3} />
      )}

      {sinResultados && (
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

      {hayDatos && !sinResultados && (
        <section
          className={styles.lista}
          aria-labelledby={idTituloLista}
          aria-busy={actualizando ? 'true' : undefined}
        >
          <div className={styles.cabeceraLista}>
            <div className={styles.conteo}>
              <Encabezado nivel={2} id={idTituloLista} tabIndex={-1} className={styles.tituloLista}>
                {variasPaginas && tramo
                  ? textoTramo(tramo, ...SUSTANTIVO)
                  : cantidadDe(sobre.total, ...SUSTANTIVO)}
              </Encabezado>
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
