import * as Dialog from '@radix-ui/react-dialog';
import { useRef } from 'react';
import Button from '../Button/Button.jsx';
import styles from './BottomSheet.module.css';

const PRIMER_CAMPO = 'input:not([disabled]), select:not([disabled]), textarea:not([disabled])';

/**
 * Hoja inferior para el celular (Radix Dialog, D18): las opciones de un filtro, al alcance del pulgar (decisión 11 de
 * la maqueta). En escritorio, lo mismo va en un desplegable liviano (Radix Popover): ver FilterChip.
 *
 * Comportamiento:
 * - Modal: velo detrás (--capa-velo) y la hoja encima (--capa-hoja), en un portal al final del body. El resto de la
 *   página queda inerte y el foco queda atrapado en la hoja.
 * - Se cierra con Esc, con «Cerrar» (arriba, a la derecha del título), tocando el velo y con el «Listo» del pie (que
 *   cierra la hoja desde `onAbiertaChange`, como hace FilterChip): es un panel liviano, no una confirmación. Lo que
 *   se elige adentro lo decide la pantalla: la hoja no aplica nada al cerrarse, y los filtros se aplican al elegir
 *   (decisiones 7 y 11), sin «Aplicar».
 * - Al abrir, el foco va al primer campo de la hoja (la primera opción); si no hay campos, a «Cerrar».
 * - Al cerrar, el foco vuelve a lo que tenía el foco al abrirse (el chip o el botón que la abrió).
 * - El título se ve siempre y es el nombre accesible del diálogo.
 * - Entra con fundido y una escala leve desde abajo; con «reducir movimiento» aparece sin animación.
 *
 * Se usa controlada (`abierta` + `onAbiertaChange`) o con `disparador` (Dialog.Trigger asChild), igual que
 * ConfirmDialog.
 *
 * @param {object} props
 * @param {boolean} [props.abierta] Controlada: si está abierta.
 * @param {(abierta: boolean) => void} [props.onAbiertaChange] Avisa cada vez que se abre o se cierra.
 * @param {import('react').ReactElement} [props.disparador] Botón que la abre.
 * @param {string} props.titulo Lo que se elige: «Habilidades». Se ve arriba y nombra al diálogo.
 * @param {string} [props.descripcion] Una línea debajo del título, conectada como descripción.
 * @param {import('react').ReactNode} props.children Contenido: en general, un <fieldset> con opciones.
 * @param {import('react').ReactNode} [props.pie] Botones fijos al pie de la hoja («Limpiar», «Listo»).
 * @param {string} [props.textoCerrar] Por defecto, «Cerrar».
 */
export default function BottomSheet({
  abierta,
  onAbiertaChange,
  disparador,
  titulo,
  descripcion,
  children,
  pie,
  textoCerrar = 'Cerrar',
}) {
  const cuerpoRef = useRef(null);
  const origenRef = useRef(null);

  function alAbrir(evento) {
    // Todavía no se movió el foco: lo enfocado es lo que abrió la hoja (con o sin `disparador`).
    origenRef.current = document.activeElement;
    const campo = cuerpoRef.current?.querySelector(PRIMER_CAMPO);
    if (campo) {
      evento.preventDefault();
      campo.focus();
    }
  }

  function alCerrar(evento) {
    const origen = origenRef.current;
    origenRef.current = null;
    if (origen && origen.isConnected && origen !== document.body) {
      evento.preventDefault();
      origen.focus();
    }
  }

  return (
    <Dialog.Root open={abierta} onOpenChange={onAbiertaChange}>
      {disparador && <Dialog.Trigger asChild>{disparador}</Dialog.Trigger>}
      <Dialog.Portal>
        <Dialog.Overlay className={styles.velo} />
        <Dialog.Content
          className={styles.hoja}
          onOpenAutoFocus={alAbrir}
          onCloseAutoFocus={alCerrar}
          {...(descripcion ? {} : { 'aria-describedby': undefined })}
        >
          <div className={styles.cabeza}>
            <Dialog.Title className={styles.titulo}>{titulo}</Dialog.Title>
            <Dialog.Close asChild>
              <Button variante="sutil" tamano="chico">
                {textoCerrar}
              </Button>
            </Dialog.Close>
          </div>
          {descripcion && (
            <Dialog.Description className={styles.descripcion}>{descripcion}</Dialog.Description>
          )}
          <div ref={cuerpoRef} className={styles.cuerpo}>
            {children}
          </div>
          {pie && <div className={styles.pie}>{pie}</div>}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
