import { useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useActualizarProyecto, useProyecto } from '../../api/proyectos.js';
import Button from '../../components/Button/Button.jsx';
import ConfirmDialog from '../../components/ConfirmDialog/ConfirmDialog.jsx';
import useToast from '../../components/Toast/useToast.js';
import { EstadoProyecto } from '../../lib/enums.js';
import useSesion from '../../sesion/useSesion.js';
import { AVISO_DEL_ULTIMO_LOGRO, consecuenciasDeFinalizar } from './avance/avance.js';
import { errorAlFinalizar } from './avance/avisosDeLogros.js';
import styles from './CabeceraDeGestion.module.css';

/**
 * Cabecera de toda la gestión de un proyecto (ficha bruno-logros.md): el nombre del proyecto y «Finalizar proyecto».
 *
 * - Pide el proyecto con la misma consulta que cada sección (TanStack Query la comparte). Mientras carga, si falla o si es de otro
 *   colectivo no dibuja nada: de esos estados se ocupa la sección (CargaDelProyecto).
 * - «Finalizar proyecto» solo se ofrece si el proyecto no está finalizado. Es irreversible: abre un ConfirmDialog que dice
 *   qué pasa, con las postulaciones pendientes (`pendientes`, campo que solo recibe el colectivo dueño).
 * - Si falla, el error va dentro del diálogo. Si el cierre quedó a medias (COLABORACION_MODIFICADA), el botón pasa a
 *   «Finalizar de nuevo».
 * - Al terminar, el foco va al nombre del proyecto y un toast lo confirma.
 */
export default function CabeceraDeGestion() {
  const { id } = useParams();
  const consulta = useProyecto(id);
  const { usuario } = useSesion();
  const { mostrar } = useToast();
  const actualizar = useActualizarProyecto(id);
  const [abierto, setAbierto] = useState(false);
  const [error, setError] = useState(null);
  const [repetir, setRepetir] = useState(false);
  const nombreRef = useRef(null);
  const botonRef = useRef(null);

  const proyecto = consulta.data;
  if (!proyecto) return null;
  if (usuario?.colectivoId && proyecto.colectivoId !== usuario.colectivoId) return null;

  const finalizado = proyecto.estado === EstadoProyecto.FINALIZADO;

  async function finalizar() {
    setError(null);
    try {
      await actualizar.mutateAsync({ estado: EstadoProyecto.FINALIZADO });
    } catch (fallo) {
      const { frase, repetir: otraVez } = errorAlFinalizar(fallo);
      setError(frase);
      setRepetir(otraVez);
      throw fallo;
    }
    mostrar(`Finalizaste «${proyecto.titulo}». Ya no recibe postulaciones.`);
    // El botón desaparece al finalizar: el foco va al nombre
    setTimeout(() => nombreRef.current?.focus(), 0);
  }

  return (
    <div className={styles.cabecera}>
      <p ref={nombreRef} tabIndex={-1} className={styles.nombre}>
        <span className={styles.rotulo}>Proyecto</span> {proyecto.titulo}
      </p>
      {!finalizado && (
        <Button
          ref={botonRef}
          variante="peligro"
          tamano="chico"
          onClick={() => {
            setError(null);
            setAbierto(true);
          }}
        >
          Finalizar proyecto
        </Button>
      )}
      <ConfirmDialog
        abierto={abierto}
        onAbiertoChange={setAbierto}
        titulo={`¿Finalizar «${proyecto.titulo}»?`}
        descripcion="Al finalizarlo:"
        textoConfirmar={repetir ? 'Finalizar de nuevo' : 'Sí, finalizar'}
        textoConfirmando="Finalizando…"
        textoCancelar="Seguir trabajando"
        peligro
        error={error}
        focoAlCerrar={nombreRef}
        onConfirmar={finalizar}
      >
        <ul className={styles.consecuencias}>
          {consecuenciasDeFinalizar(proyecto.pendientes ?? 0).map((texto) => (
            <li key={texto}>{texto}</li>
          ))}
        </ul>
        <p>{AVISO_DEL_ULTIMO_LOGRO}</p>
      </ConfirmDialog>
    </div>
  );
}
