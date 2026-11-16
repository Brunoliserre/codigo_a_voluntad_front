import { useEffect, useId, useRef, useState } from 'react';
import { useHabilidades } from '../../../api/catalogos.js';
import { useQuitarPerfil } from '../../../api/proyectos.js';
import Encabezado from '../../../catalogo/Encabezado.jsx';
import Banner from '../../../components/Banner/Banner.jsx';
import Button from '../../../components/Button/Button.jsx';
import ConfirmDialog from '../../../components/ConfirmDialog/ConfirmDialog.jsx';
import useToast from '../../../components/Toast/useToast.js';
import { EstadoProyecto } from '../../../lib/enums.js';
import { FRASES } from '../../../lib/errores.js';
import TituloDePestana from '../../errores/TituloDePestana.jsx';
import CargaDelProyecto from '../CargaDelProyecto.jsx';
import BloqueDeBusqueda from './BloqueDeBusqueda.jsx';
import FormularioDePerfil from './FormularioDePerfil.jsx';
import PerfilDelProyecto from './PerfilDelProyecto.jsx';
import { estadoDeBusqueda } from './perfiles.js';
import styles from './PerfilesYBusquedas.module.css';

const TITULO = 'Perfiles y búsquedas';

/**
 * Perfiles y búsquedas (/mis-proyectos/:id/perfiles, ficha bruno-perfiles-y-cupo.md): una sección de la gestión del
 * proyecto donde el colectivo abre o cierra la búsqueda, ajusta el cupo de cada perfil, agrega un perfil, corrige uno o
 * quita uno que nadie usó. Es un producto con variantes: cada perfil es una variante y el cupo es su stock.
 *
 * - Arriba, el bloque «Búsqueda» (BloqueDeBusqueda.jsx). Hoy la API la tiene por proyecto y no por perfil (decisión 37):
 *   vale para todos los perfiles.
 * - Cada perfil (PerfilDelProyecto.jsx) con su cupo ocupado, «Editar el perfil …» y «Quitar el perfil …».
 * - «Editar el perfil …» y «Agregar un perfil» abren un formulario en el lugar (FormularioDePerfil.jsx): hay uno abierto a
 *   la vez, y al cerrarse el foco vuelve al botón que lo abrió.
 * - «Quitar el perfil …» pregunta con un diálogo («¿Quitar el perfil …?», con «Cancelar» de foco inicial). Si falla, el
 *   error queda dentro del diálogo.
 * - Un proyecto finalizado queda de solo lectura: se ven los perfiles y la búsqueda, sin botones de cambio.
 * - Cargando, 404, otro colectivo y los errores de la carga los resuelve CargaDelProyecto.
 *
 * Props: todas opcionales y pensadas para /catalogo y los tests (la ruta no pasa ninguna).
 * - `editandoInicial`: el id del perfil que arranca en edición. `agregandoInicial`: arranca el formulario de agregar.
 * - `formularioInicial`: props para ese formulario (`valoresIniciales`, `validarAlMontar`, `avisoInicial`).
 * - `avisoDeBusquedaInicial`: un aviso de error en el bloque de la búsqueda.
 * - `enfocar` (por defecto sí): con false no mueve el foco; en /catalogo no hay que robárselo a la página.
 */
export default function PerfilesYBusquedas(props) {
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
  agregandoInicial = false,
  formularioInicial,
  avisoDeBusquedaInicial = null,
  enfocar = true,
}) {
  const { mostrar } = useToast();
  const habilidades = useHabilidades();
  const quitar = useQuitarPerfil(proyecto.id);
  const idBase = useId();
  const [editando, setEditando] = useState(editandoInicial);
  const [agregando, setAgregando] = useState(agregandoInicial);
  const [quitando, setQuitando] = useState(null);
  const [errorAlQuitar, setErrorAlQuitar] = useState(null);
  const [foco, setFoco] = useState(null);
  const botonDeQuitarRef = useRef(null);

  const finalizado = proyecto.estado === EstadoProyecto.FINALIZADO;
  const { recibe } = estadoDeBusqueda(proyecto);
  const perfiles = proyecto.perfiles ?? [];

  const idTituloDePerfiles = `${idBase}-perfiles`;
  const idAgregar = `${idBase}-agregar`;
  const idDe = (perfil, parte) => `${idBase}-${perfil.id}-${parte}`;

  // El foco vuelve al botón que abrió el formulario, después de que éste se cierra
  useEffect(() => {
    if (foco && enfocar) document.getElementById(foco.id)?.focus();
  }, [foco, enfocar]);

  function editar(perfil) {
    setAgregando(false);
    setEditando(perfil.id);
  }

  function cerrarEdicion(perfil) {
    setEditando(null);
    setFoco({ id: idDe(perfil, 'editar') });
  }

  function agregar() {
    setEditando(null);
    setAgregando(true);
  }

  function cerrarAgregar() {
    setAgregando(false);
    setFoco({ id: idAgregar });
  }

  function pedirQuitar(perfil, evento) {
    // Safari no enfoca un botón al tocarlo: sin esto el diálogo no sabría a qué botón devolver el foco
    evento?.currentTarget?.focus();
    botonDeQuitarRef.current = evento?.currentTarget ?? null;
    setErrorAlQuitar(null);
    setQuitando(perfil);
  }

  async function confirmarQuitar() {
    setErrorAlQuitar(null);
    try {
      await quitar.mutateAsync(quitando.id);
      mostrar(`Quitaste el perfil ${quitando.descripcion}.`);
      setQuitando(null);
      setFoco({ id: idTituloDePerfiles });
    } catch (error) {
      setErrorAlQuitar(error?.frase ?? FRASES.INESPERADO);
      throw error;
    }
  }

  return (
    <div className={styles.pantalla}>
      <TituloDePestana titulo={TITULO} />
      <Encabezado nivel={1} className={styles.titulo}>
        {TITULO}
      </Encabezado>

      {finalizado && (
        <Banner
          tipo="aviso"
          titulo="Este proyecto está finalizado. Sus perfiles quedan como estaban."
        />
      )}

      <BloqueDeBusqueda
        proyecto={proyecto}
        soloLectura={finalizado}
        alRecargar={alRecargar}
        avisoInicial={avisoDeBusquedaInicial}
      />

      <section className={styles.perfiles} aria-labelledby={idTituloDePerfiles}>
        <Encabezado nivel={2} id={idTituloDePerfiles} tabIndex={-1} className={styles.subtitulo}>
          Perfiles
        </Encabezado>

        {perfiles.length === 0 && (
          <p className={styles.notaDeCupo}>
            Este proyecto no tiene perfiles. Agregá uno para recibir postulaciones.
          </p>
        )}

        <ul className={styles.listaDePerfiles}>
          {perfiles.map((perfil) => (
            <li key={perfil.id}>
              {editando === perfil.id ? (
                <FormularioDePerfil
                  proyecto={proyecto}
                  perfil={perfil}
                  habilidades={habilidades}
                  alTerminar={() => cerrarEdicion(perfil)}
                  alCancelar={() => cerrarEdicion(perfil)}
                  alRecargar={alRecargar}
                  enfocar={enfocar}
                  {...formularioInicial}
                />
              ) : (
                <PerfilDelProyecto
                  proyecto={proyecto}
                  perfil={perfil}
                  recibe={recibe}
                  soloLectura={finalizado}
                  idTitulo={idDe(perfil, 'titulo')}
                  idEditar={idDe(perfil, 'editar')}
                  idQuitar={idDe(perfil, 'quitar')}
                  alEditar={() => editar(perfil)}
                  alQuitar={(evento) => pedirQuitar(perfil, evento)}
                />
              )}
            </li>
          ))}
        </ul>

        {!finalizado &&
          (agregando ? (
            <FormularioDePerfil
              proyecto={proyecto}
              habilidades={habilidades}
              alTerminar={cerrarAgregar}
              alCancelar={cerrarAgregar}
              alRecargar={alRecargar}
              enfocar={enfocar}
              {...formularioInicial}
            />
          ) : (
            <div>
              <Button id={idAgregar} variante="contorno" onClick={agregar}>
                Agregar un perfil
              </Button>
            </div>
          ))}
      </section>

      <ConfirmDialog
        abierto={quitando !== null}
        onAbiertoChange={(abierto) => {
          if (!abierto) {
            setQuitando(null);
            setErrorAlQuitar(null);
          }
        }}
        titulo={`¿Quitar el perfil ${quitando?.descripcion ?? ''}?`}
        descripcion="Deja de aparecer en la página del proyecto. No se puede deshacer."
        textoConfirmar="Quitar el perfil"
        textoConfirmando="Quitando el perfil…"
        textoCancelar="Cancelar"
        peligro
        error={errorAlQuitar}
        focoAlCerrar={botonDeQuitarRef}
        onConfirmar={confirmarQuitar}
      />
    </div>
  );
}
