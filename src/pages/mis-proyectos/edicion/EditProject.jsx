import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useEffectEvent, useId, useState } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useActualizarProyecto, useProyecto } from '../../../api/proyectos.js';
import Encabezado from '../../../catalogo/Encabezado.jsx';
import { useNivelDeTitulo } from '../../../catalogo/enMuestra.js';
import Banner from '../../../components/Banner/Banner.jsx';
import Button from '../../../components/Button/Button.jsx';
import ConfirmDialog from '../../../components/ConfirmDialog/ConfirmDialog.jsx';
import ErrorPage from '../../../components/ErrorPage/ErrorPage.jsx';
import Skeleton from '../../../components/Skeleton/Skeleton.jsx';
import useToast from '../../../components/Toast/useToast.js';
import { EstadoProyecto } from '../../../lib/enums.js';
import { FRASES } from '../../../lib/errores.js';
import useSesion from '../../../sesion/useSesion.js';
import ErrorDePantalla from '../../errores/ErrorDePantalla.jsx';
import TituloDePestana from '../../errores/TituloDePestana.jsx';
import { clasificarErrorDeEnvio } from '../alta/erroresDelAlta.js';
import { esquemaDeDatos } from '../alta/esquemaDeAlta.js';
import PasoDatos from '../alta/PasoDatos.jsx';
import { avisoDeConflicto, avisoDeCorte, avisoDeServidor, avisoSimple } from './avisosDeEdicion.js';
import { aCambios, hayCambios, valoresDeProyecto } from './cuerpoDeEdicion.js';
import styles from './EditProject.module.css';

const TITULO_DE_PESTANA = 'Editar proyecto';
const CAMPOS = ['titulo', 'descripcion', 'enlaceSistema', 'enlaceCodigoFuente'];
const IR_A_MIS_PROYECTOS = [{ texto: 'Volver a Mis proyectos', href: '/mis-proyectos' }];

/**
 * Editar un proyecto (/mis-proyectos/:id/editar, ficha bruno-mis-proyectos.md): una sola pantalla con los cuatro
 * datos del paso 1 del alta (decisión 51). Los perfiles, el cupo y la búsqueda se cambian en «Perfiles y búsquedas»,
 * y la nota de arriba lo dice con su enlace.
 *
 * Va dentro de la gestión del proyecto (ProjectManagementLayout). Cada estado, de afuera hacia adentro:
 * - Cargando: Skeleton. 401, 403 y 404 de la carga reemplazan la pantalla (ErrorDePantalla); la red y el servidor
 *   van en un aviso con «Reintentar».
 * - Proyecto de otro colectivo: la página «Este proyecto es de otro colectivo». `GET /proyectos/:id` es público y no da
 *   403: se compara el `colectivoId` del proyecto con el de la sesión. El 403 del PATCH queda de red de seguridad.
 * - Proyecto finalizado: sin formulario, el aviso «Este proyecto está finalizado. Ya no se puede editar.» y el enlace a
 *   la página pública.
 * - Con datos: el formulario, que manda solo lo que cambió.
 *
 * El formulario (FormularioDeEdicion):
 * - «Guardar cambios» queda con aria-disabled mientras no cambió nada, con la nota «No hay cambios para guardar.».
 * - Cada campo con su frase, las mismas del paso 1. Un enlace que se vacía se borra (se manda `null`).
 * - «Cancelar» con cambios pregunta «¿Descartar los cambios?». Las otras salidas (un enlace de la barra, «atrás» del
 *   navegador) no preguntan: bloquearlas pide el router de datos y /catalogo usa otro.
 * - Errores al guardar (avisosDeEdicion.js): un 409 trae «Volver a cargar» (finalizado, o cambiado por otro pedido); un
 *   corte al enviar no afirma que se guardó; un 5xx deja «Reintentar»; un 400 con campos los marca junto a cada campo.
 * - Éxito: toast «Guardaste los cambios de «…».» y de vuelta a la sección de donde vino (o a Postulaciones).
 *
 * Props: todas opcionales y pensadas para /catalogo y los tests (la ruta no pasa ninguna), como en NewProject.
 * - `valoresIniciales`: lo escrito al arrancar, en lugar de los datos del proyecto.
 * - `validarAlMontar`: valida al montar, para ver los errores. `avisoInicial`: un aviso de error al guardar.
 * - `enfocar` (por defecto sí): con false no mueve el foco; en /catalogo no hay que robárselo a la página.
 */
export default function EditProject(props) {
  const { id } = useParams();
  const proyecto = useProyecto(id);
  const { usuario } = useSesion();
  const nivelDePagina = useNivelDeTitulo(1);
  const [version, setVersion] = useState(0);
  const enfocar = props.enfocar ?? true;

  // «Volver a cargar»: trae el proyecto como quedó y vuelve a armar el formulario con eso
  async function recargar() {
    await proyecto.refetch();
    setVersion((n) => n + 1);
  }

  // 401, 403 y 404 de la carga reemplazan la pantalla; la página de error pone su <h1> y su pestaña
  if (proyecto.isError) {
    return (
      <ErrorDePantalla
        error={proyecto.error}
        recurso="este proyecto"
        tratar400ComoNoExiste
        onReintentar={() => proyecto.refetch()}
        reintentando={proyecto.isFetching}
        noExiste={{ titulo: 'No encontramos este proyecto', acciones: IR_A_MIS_PROYECTOS }}
        enfocar={enfocar}
      />
    );
  }

  if (proyecto.isPending) {
    return (
      <div className={styles.pantalla}>
        <TituloDePestana titulo={TITULO_DE_PESTANA} />
        <Encabezado nivel={1} className={styles.titulo}>
          Editar proyecto
        </Encabezado>
        <Skeleton etiqueta="Cargando el proyecto…" forma="lineas" cantidad={6} />
      </div>
    );
  }

  const datos = proyecto.data;

  if (usuario?.colectivoId && datos.colectivoId !== usuario.colectivoId) {
    return (
      <>
        <TituloDePestana titulo="Este proyecto es de otro colectivo" />
        <ErrorPage
          tipo="sin-permiso"
          titulo="Este proyecto es de otro colectivo"
          descripcion="Solo el colectivo que lo publicó puede editarlo."
          acciones={IR_A_MIS_PROYECTOS}
          nivelTitulo={nivelDePagina}
          enfocar={enfocar}
        />
      </>
    );
  }

  if (datos.estado === EstadoProyecto.FINALIZADO) {
    return (
      <div className={styles.pantalla}>
        <TituloDePestana titulo={TITULO_DE_PESTANA} />
        <Encabezado nivel={1} className={styles.titulo}>
          {`Editar «${datos.titulo}»`}
        </Encabezado>
        <Banner tipo="aviso" titulo="Este proyecto está finalizado. Ya no se puede editar.">
          <p>
            <Link to={`/proyectos/${encodeURIComponent(datos.id)}`}>Ver la página pública</Link>
          </p>
        </Banner>
      </div>
    );
  }

  return <FormularioDeEdicion key={version} proyecto={datos} alRecargar={recargar} {...props} />;
}

function FormularioDeEdicion({
  proyecto,
  alRecargar,
  valoresIniciales,
  validarAlMontar = false,
  avisoInicial = null,
  enfocar = true,
}) {
  const navigate = useNavigate();
  const ubicacion = useLocation();
  const { mostrar } = useToast();
  const actualizar = useActualizarProyecto(proyecto.id);
  const idBase = useId();
  const idNota = `${idBase}-nota`;

  const metodos = useForm({
    resolver: zodResolver(esquemaDeDatos),
    defaultValues: valoresIniciales ?? valoresDeProyecto(proyecto),
    shouldFocusError: false,
  });
  const {
    control,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors, isSubmitting },
  } = metodos;

  const [aviso, setAviso] = useState(avisoInicial);
  const [resumen, setResumen] = useState(null);
  const [confirmando, setConfirmando] = useState(false);

  const valores = useWatch({ control });
  const conCambios = hayCambios({ ...valoresDeProyecto(proyecto), ...valores }, proyecto);

  // De vuelta a la sección de donde vino la persona; si entró directo por la URL, a Postulaciones
  function salir() {
    if (ubicacion.key !== 'default') navigate(-1);
    else
      navigate(`/mis-proyectos/${encodeURIComponent(proyecto.id)}/postulaciones`, {
        replace: true,
      });
  }

  // Un error: el foco va a su campo. Dos o más: el resumen con un enlace a cada uno
  function avisarDeLosErrores(campos) {
    if (campos.length === 1) {
      setResumen(null);
      if (enfocar) setFocus(campos[0]);
    } else {
      setResumen((anterior) => ({ campos, intento: (anterior?.intento ?? 0) + 1 }));
    }
  }

  const alFaltarDatos = (fallos) => avisarDeLosErrores(CAMPOS.filter((campo) => fallos[campo]));

  function contarElError(error) {
    if (error?.status === 409) {
      setAviso(avisoDeConflicto(error.frase));
    } else if (error?.status === 403 || error?.status === 404) {
      setAviso(avisoSimple(error.frase));
    } else {
      const clasificado = clasificarErrorDeEnvio(error);
      if (clasificado.tipo === 'campos') {
        for (const { campo, mensaje } of clasificado.campos) {
          setError(campo, { type: 'server', message: mensaje });
        }
        setAviso(null);
        avisarDeLosErrores(clasificado.campos.map((c) => c.campo));
      } else if (clasificado.tipo === 'corte') {
        setAviso(avisoDeCorte());
      } else {
        setAviso(avisoDeServidor(error?.frase ?? FRASES.INESPERADO));
      }
    }
  }

  async function guardar(completos) {
    if (!conCambios) return;
    setAviso(null);
    setResumen(null);
    try {
      await actualizar.mutateAsync(aCambios(completos, proyecto));
      mostrar(`Guardaste los cambios de «${completos.titulo.trim()}».`);
      salir();
    } catch (error) {
      contarElError(error);
    }
  }

  // Para /catalogo: muestra los errores sin que nadie toque «Guardar cambios»
  const validarElFormulario = useEffectEvent(() => handleSubmit(() => {}, alFaltarDatos)());
  useEffect(() => {
    if (!validarAlMontar) return undefined;
    const espera = setTimeout(validarElFormulario, 0);
    return () => clearTimeout(espera);
  }, [validarAlMontar]);

  const accionDelAviso = aviso?.accion;

  return (
    <div className={styles.pantalla}>
      <TituloDePestana titulo={TITULO_DE_PESTANA} />
      <Encabezado nivel={1} className={styles.titulo}>
        {`Editar «${proyecto.titulo}»`}
      </Encabezado>
      <p className={styles.nota}>
        Los perfiles, el cupo y la búsqueda se cambian en{' '}
        <Link to={`/mis-proyectos/${encodeURIComponent(proyecto.id)}/perfiles`}>
          Perfiles y búsquedas
        </Link>
        .
      </p>

      {resumen && (
        <Banner
          key={resumen.intento}
          titulo={`Revisá ${resumen.campos.length} campos antes de guardar.`}
          anuncio="ninguno"
          enfocar={enfocar}
        >
          <ul>
            {resumen.campos.map((campo) => (
              <li key={campo}>
                <a
                  href={`#${campo}`}
                  onClick={(evento) => {
                    evento.preventDefault();
                    setFocus(campo);
                  }}
                >
                  {errors[campo]?.message}
                </a>
              </li>
            ))}
          </ul>
        </Banner>
      )}

      {aviso && (
        <Banner
          titulo={aviso.titulo}
          onReintentar={
            accionDelAviso === 'recargar'
              ? alRecargar
              : accionDelAviso === 'reintentar'
                ? handleSubmit(guardar, alFaltarDatos)
                : undefined
          }
          textoReintentar={accionDelAviso === 'recargar' ? 'Volver a cargar' : 'Reintentar'}
        >
          {(aviso.detalle ?? []).map((parrafo) => (
            <p key={parrafo}>{parrafo}</p>
          ))}
        </Banner>
      )}

      <FormProvider {...metodos}>
        <form
          className={styles.formulario}
          noValidate
          onSubmit={handleSubmit(guardar, alFaltarDatos)}
        >
          <PasoDatos />
          <div className={styles.acciones}>
            <Button
              type="submit"
              variante="principal"
              cargando={isSubmitting}
              textoCargando="Guardando cambios…"
              aria-disabled={conCambios ? undefined : 'true'}
              aria-describedby={conCambios ? undefined : idNota}
            >
              Guardar cambios
            </Button>
            <Button
              variante="contorno"
              onClick={() => (conCambios ? setConfirmando(true) : salir())}
            >
              Cancelar
            </Button>
          </div>
          {!conCambios && (
            <p id={idNota} className={styles.notaChica}>
              No hay cambios para guardar.
            </p>
          )}
        </form>
      </FormProvider>

      <ConfirmDialog
        abierto={confirmando}
        onAbiertoChange={setConfirmando}
        titulo="¿Descartar los cambios?"
        descripcion="Lo que cambiaste en este proyecto no se guarda."
        textoConfirmar="Descartar los cambios"
        textoCancelar="Seguir editando"
        peligro
        onConfirmar={salir}
      />
    </div>
  );
}
