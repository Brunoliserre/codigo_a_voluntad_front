import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAgregarLogro, useQuitarLogro } from '../../../api/proyectos.js';
import Encabezado from '../../../catalogo/Encabezado.jsx';
import { useNivelDeTitulo } from '../../../catalogo/enMuestra.js';
import Banner from '../../../components/Banner/Banner.jsx';
import Button from '../../../components/Button/Button.jsx';
import ConfirmDialog from '../../../components/ConfirmDialog/ConfirmDialog.jsx';
import EmptyState from '../../../components/EmptyState/EmptyState.jsx';
import LogroList from '../../../components/LogroList/LogroList.jsx';
import useToast from '../../../components/Toast/useToast.js';
import { EstadoProyecto } from '../../../lib/enums.js';
import { FRASES } from '../../../lib/errores.js';
import TituloDePestana from '../../errores/TituloDePestana.jsx';
import CargaDelProyecto from '../CargaDelProyecto.jsx';
import { avisoSimple } from '../edicion/avisosDeEdicion.js';
import { fechaParaLaApi, notaDeBorrarUnLogro, textoDeLogroCargado } from './avance.js';
import { clasificarErrorDeLogro } from './avisosDeLogros.js';
import FormularioDeLogro from './FormularioDeLogro.jsx';
import styles from './AvanceYLogros.module.css';

const TITULO = 'Avance y logros';

/**
 * Avance y logros (/mis-proyectos/:id/avance, ficha bruno-logros.md): una sección de la gestión del proyecto donde el
 * colectivo cuenta cuánto avanzó cargando logros, los corrige y los borra. Es un seguimiento: una línea de hitos con su fecha y,
 * arriba, el avance del proyecto, que es el del ÚLTIMO logro cargado (no el de la fecha más reciente).
 *
 * - El resumen, la línea de hitos y el formulario «Cargar un logro» son LogroList (components/LogroList), que ya valida y
 *   avisa, sin bloquear, cuando el porcentaje es menor que el avance actual.
 * - Cada logro tiene «Corregir el logro …» (abre FormularioDeLogro en el lugar) y «Borrar el logro …» (ConfirmDialog con
 *   «Cancelar» de foco inicial, que dice cómo cambia el avance). Hay un formulario de corrección abierto a la vez y, al
 *   cerrarse, el foco vuelve al botón que lo abrió.
 * - Un proyecto finalizado queda de solo lectura: se ven el avance y los logros, sin formulario ni botones.
 * - «Finalizar proyecto» no está acá: vive en la cabecera de toda la gestión (CabeceraDeGestion).
 * - Cargando, 404, otro colectivo y los errores de la carga los resuelve CargaDelProyecto.
 *
 * Props: todas opcionales y pensadas para /catalogo y los tests (la ruta no pasa ninguna).
 * - `editandoInicial`: el id del logro que arranca en corrección. `formularioInicial`: props para ese formulario
 *   (`valoresIniciales`, `validarAlMontar`, `avisoInicial`). `avisoInicial`: un aviso de error de la pantalla.
 * - `enfocar` (por defecto sí): con false no mueve el foco; en /catalogo no hay que robárselo a la página.
 */
export default function AvanceYLogros(props) {
  const enfocar = props.enfocar ?? true;
  return (
    <CargaDelProyecto tituloMientrasCarga={TITULO} enfocar={enfocar}>
      {(proyecto, recargar) => <Contenido proyecto={proyecto} alRecargar={recargar} {...props} />}
    </CargaDelProyecto>
  );
}

function Contenido({
  proyecto,
  alRecargar,
  editandoInicial = null,
  formularioInicial,
  avisoInicial = null,
  enfocar = true,
}) {
  const { mostrar } = useToast();
  const agregar = useAgregarLogro(proyecto.id);
  const quitar = useQuitarLogro(proyecto.id);
  const nivelDeTitulos = useNivelDeTitulo(2);
  const idBase = useId();
  const [editando, setEditando] = useState(editandoInicial);
  const [borrando, setBorrando] = useState(null);
  const [errorAlBorrar, setErrorAlBorrar] = useState(null);
  const [aviso, setAviso] = useState(avisoInicial);
  const [foco, setFoco] = useState(null);
  const botonDeBorrarRef = useRef(null);

  const finalizado = proyecto.estado === EstadoProyecto.FINALIZADO;
  const logros = proyecto.logros ?? [];
  const idTitulo = `${idBase}-titulo`;
  const idDe = (logro, parte) => `${idBase}-${logro.id}-${parte}`;

  // El foco vuelve al botón que abrió el formulario, después de que éste se cierra
  useEffect(() => {
    if (foco && enfocar) document.getElementById(foco.id)?.focus();
  }, [foco, enfocar]);

  async function cargarUnLogro(datos) {
    setAviso(null);
    try {
      const creado = await agregar.mutateAsync({
        descripcion: datos.descripcion,
        porcentajeConcrecion: datos.porcentajeConcrecion,
        ...(datos.fecha ? { fecha: fechaParaLaApi(datos.fecha) } : {}),
      });
      mostrar(textoDeLogroCargado(creado?.porcentajeConcrecion ?? datos.porcentajeConcrecion));
      return true;
    } catch (error) {
      const clasificado = clasificarErrorDeLogro(error);
      setAviso(clasificado.tipo === 'aviso' ? clasificado.aviso : avisoSimple(error.frase));
      // LogroList conserva lo escrito cuando se devuelve false
      return false;
    }
  }

  function corregir(logro) {
    setEditando(logro.id);
  }

  function cerrarCorreccion(logro) {
    setEditando(null);
    setFoco({ id: idDe(logro, 'corregir') });
  }

  function pedirBorrar(logro, evento) {
    // Safari no enfoca un botón al tocarlo: sin esto el diálogo no sabría a qué botón devolver el foco
    evento?.currentTarget?.focus();
    botonDeBorrarRef.current = evento?.currentTarget ?? null;
    setErrorAlBorrar(null);
    setBorrando(logro);
  }

  async function confirmarBorrar() {
    setErrorAlBorrar(null);
    try {
      await quitar.mutateAsync(borrando.id);
      mostrar('Borraste el logro.');
      setBorrando(null);
      setFoco({ id: idTitulo });
    } catch (error) {
      setErrorAlBorrar(error?.frase ?? FRASES.INESPERADO);
      throw error;
    }
  }

  const accionesDe = finalizado
    ? undefined
    : (logro) =>
        editando === logro.id ? (
          <FormularioDeLogro
            proyecto={proyecto}
            logro={logro}
            alTerminar={() => cerrarCorreccion(logro)}
            alCancelar={() => cerrarCorreccion(logro)}
            alRecargar={alRecargar}
            enfocar={enfocar}
            {...formularioInicial}
          />
        ) : (
          <>
            <Button
              id={idDe(logro, 'corregir')}
              variante="contorno"
              tamano="chico"
              onClick={() => corregir(logro)}
            >
              {`Corregir el logro ${logro.descripcion}`}
            </Button>
            <Button
              id={idDe(logro, 'borrar')}
              variante="sutil"
              tamano="chico"
              onClick={(evento) => pedirBorrar(logro, evento)}
            >
              {`Borrar el logro ${logro.descripcion}`}
            </Button>
          </>
        );

  const accionDelAviso = aviso?.accion;

  return (
    <div className={styles.pantalla}>
      <TituloDePestana titulo={TITULO} />
      <Encabezado nivel={1} id={idTitulo} tabIndex={-1} className={styles.titulo}>
        {TITULO}
      </Encabezado>

      {finalizado && (
        <Banner
          tipo="aviso"
          titulo="Este proyecto está finalizado. Su avance y sus logros quedan a la vista en la página pública."
        >
          <p>
            <Link to={`/proyectos/${encodeURIComponent(proyecto.id)}`}>Ver la página pública</Link>
          </p>
        </Banner>
      )}

      {aviso && (
        <Banner
          titulo={aviso.titulo}
          onReintentar={accionDelAviso === 'recargar' ? alRecargar : undefined}
          textoReintentar="Volver a cargar"
        >
          {(aviso.detalle ?? []).map((parrafo) => (
            <p key={parrafo}>{parrafo}</p>
          ))}
        </Banner>
      )}

      {logros.length === 0 && !finalizado && (
        <EmptyState
          nivel={nivelDeTitulos}
          titulo="Todavía no cargaste logros"
          descripcion="Cada logro cuenta algo que el equipo terminó y cuánto avanzó el proyecto con eso. Se ve en la página pública."
        />
      )}

      <LogroList
        logros={logros}
        porcentajeActual={proyecto.porcentajeActual}
        onAgregar={finalizado ? undefined : cargarUnLogro}
        accionesDe={accionesDe}
        agregando={agregar.isPending}
        nivelTitulo={nivelDeTitulos}
      />

      <ConfirmDialog
        abierto={borrando !== null}
        onAbiertoChange={(abierto) => {
          if (!abierto) {
            setBorrando(null);
            setErrorAlBorrar(null);
          }
        }}
        titulo={`¿Borrar el logro «${borrando?.descripcion ?? ''}»?`}
        descripcion="Deja de verse en la página del proyecto. No se puede deshacer."
        textoConfirmar="Borrar el logro"
        textoConfirmando="Borrando el logro…"
        textoCancelar="Cancelar"
        peligro
        error={errorAlBorrar}
        focoAlCerrar={botonDeBorrarRef}
        onConfirmar={confirmarBorrar}
      >
        {borrando && notaDeBorrarUnLogro(logros, borrando) && (
          <p>{notaDeBorrarUnLogro(logros, borrando)}</p>
        )}
      </ConfirmDialog>
    </div>
  );
}
