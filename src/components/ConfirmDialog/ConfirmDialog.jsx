import * as Dialog from '@radix-ui/react-dialog';
import { useRef, useState } from 'react';
import Button from '../Button/Button.jsx';
import styles from './ConfirmDialog.module.css';

const ERROR_POR_DEFECTO =
  'No sabemos si se completó. Revisá tu conexión y fijate si el cambio ya figura antes de volver a intentar.';

function enfocable(elemento) {
  return elemento && elemento.isConnected && !elemento.disabled;
}

/**
 * Diálogo de confirmación antes de una acción que no se puede deshacer (Radix Dialog, D18).
 *
 * Comportamiento:
 * - Modal: el resto de la página queda inerte detrás de un velo. Esc cierra; tocar afuera NO cierra.
 * - El foco inicial va a la opción segura (cancelar), nunca a la destructiva.
 * - Al cerrar, el foco vuelve al elemento que tenía el foco al abrirse (el botón que lo abrió). Si ese elemento ya no
 *   está o quedó deshabilitado (por ejemplo, el ítem se retiró), va a `focoAlCerrar` si se pasa, y si no, al <main>.
 * - Confirmar llama a `onConfirmar`. Si devuelve una promesa, mientras está pendiente el diálogo queda «enviando»:
 *   el botón de confirmar (Button con `cargando`) muestra `textoConfirmando` con aria-busy, los dos botones quedan con
 *   aria-disabled (no se usa `disabled` para que el foco no se pierda) y NO se puede cerrar (ni Esc ni Cancelar): la acción ya salió y
 *   cerrar a mitad dejaría a la persona sin saber cómo terminó. La maqueta no tiene este estado; es una decisión del
 *   paso 1 (N-104).
 * - Si la promesa se cumple, el diálogo se cierra. Si se rechaza, queda abierto y muestra el error adentro
 *   (role="alert"): el de la prop `error` o, si no hay, uno genérico que no afirma si se guardó o no.
 *
 * Se usa controlado (`abierto` + `onAbiertoChange`) o con `disparador`, el botón que lo abre (cualquier elemento
 * que acepte ref y onClick; se monta con Dialog.Trigger asChild).
 *
 * @param {object} props
 * @param {boolean} [props.abierto] Controlado: si está abierto. Sin esta prop, el estado lo maneja el componente.
 * @param {(abierto: boolean) => void} [props.onAbiertoChange] Avisa cada vez que se abre o se cierra.
 * @param {import('react').ReactElement} [props.disparador] Botón que abre el diálogo (Dialog.Trigger asChild).
 * @param {string} props.titulo Pregunta que se confirma: «¿Retirar tu postulación a Frontend?». Es el nombre del diálogo.
 * @param {string} [props.descripcion] Qué pasa si se confirma. Queda conectada como descripción del diálogo.
 * @param {import('react').ReactNode} [props.children] Contenido extra debajo de la descripción (una lista, una nota).
 * @param {string} props.textoConfirmar Dice qué pasa: «Retirar postulación», no «Aceptar».
 * @param {string} [props.textoConfirmando] Texto mientras se envía: «Retirando…». Por defecto, «Enviando…».
 * @param {string} [props.textoCancelar] Opción segura. Por defecto, «Cancelar».
 * @param {() => (void | Promise<unknown>)} props.onConfirmar Acción. Si devuelve una promesa, se espera.
 * @param {boolean} [props.peligro] Botón de confirmar en variante `peligro-lleno` (acciones destructivas); si no, `principal`.
 * @param {string} [props.error] Error de envío que se muestra dentro del diálogo. Lo decide la pantalla.
 * @param {import('react').RefObject<HTMLElement>} [props.focoAlCerrar] Destino del foco al cerrar, si no sirve el de origen.
 * @param {boolean} [props.sinConfirmar] Saca el botón de confirmar: queda solo la opción segura. Para cuando el error
 *   dice que la acción ya no tiene sentido (un 409: la otra parte ya dio la baja) y lo único que se puede hacer es
 *   cerrar y volver a la lista (fichas de equipo y de postulaciones). Con `textoCancelar` se le pone el texto.
 */
export default function ConfirmDialog({
  abierto,
  onAbiertoChange,
  disparador,
  titulo,
  descripcion,
  children,
  textoConfirmar,
  textoConfirmando = 'Enviando…',
  textoCancelar = 'Cancelar',
  onConfirmar,
  peligro = false,
  error,
  focoAlCerrar,
  sinConfirmar = false,
}) {
  const controlado = abierto !== undefined;
  const [abiertoPropio, setAbiertoPropio] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [fallo, setFallo] = useState(false);
  const cancelarRef = useRef(null);
  const origenRef = useRef(null);
  const estaAbierto = controlado ? abierto : abiertoPropio;

  function cambiar(siguiente) {
    if (!siguiente && enviando) return;
    if (!controlado) setAbiertoPropio(siguiente);
    onAbiertoChange?.(siguiente);
  }

  async function confirmar() {
    if (enviando) return;
    setFallo(false);
    let resultado;
    try {
      resultado = onConfirmar?.();
    } catch {
      setFallo(true);
      return;
    }
    if (resultado && typeof resultado.then === 'function') {
      setEnviando(true);
      try {
        await resultado;
      } catch {
        setEnviando(false);
        setFallo(true);
        return;
      }
      setEnviando(false);
    }
    if (!controlado) setAbiertoPropio(false);
    onAbiertoChange?.(false);
  }

  function alAbrir(evento) {
    evento.preventDefault();
    setFallo(false);
    // Todavía no se movió el foco: lo que está enfocado es lo que abrió el diálogo.
    origenRef.current = document.activeElement;
    cancelarRef.current?.focus();
  }

  function alCerrar(evento) {
    evento.preventDefault();
    const origen = origenRef.current;
    origenRef.current = null;
    const destino = [origen, focoAlCerrar?.current].find(enfocable);
    if (destino) {
      destino.focus();
      return;
    }
    const main = document.querySelector('main');
    if (main) {
      if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');
      main.focus();
    }
  }

  const mensajeError = error || (fallo ? ERROR_POR_DEFECTO : null);

  return (
    <Dialog.Root open={estaAbierto} onOpenChange={cambiar}>
      {disparador && <Dialog.Trigger asChild>{disparador}</Dialog.Trigger>}
      <Dialog.Portal>
        <Dialog.Overlay className={styles.velo} />
        <Dialog.Content
          className={styles.dialogo}
          onOpenAutoFocus={alAbrir}
          onCloseAutoFocus={alCerrar}
          onPointerDownOutside={(evento) => evento.preventDefault()}
          onInteractOutside={(evento) => evento.preventDefault()}
          onEscapeKeyDown={(evento) => {
            if (enviando) evento.preventDefault();
          }}
          {...(descripcion ? {} : { 'aria-describedby': undefined })}
        >
          <Dialog.Title className={styles.titulo}>{titulo}</Dialog.Title>
          {descripcion && (
            <Dialog.Description className={styles.descripcion}>{descripcion}</Dialog.Description>
          )}
          {children && <div className={styles.contenido}>{children}</div>}
          {mensajeError && (
            <div role="alert" className={styles.error}>
              {/* Icon (D21) no trae un ícono de error: el ✕ es propio, igual que el de Banner. */}
              <svg
                className={styles.errorIcono}
                viewBox="0 0 24 24"
                aria-hidden="true"
                focusable="false"
              >
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
              <p>{mensajeError}</p>
            </div>
          )}
          <div className={styles.botones}>
            <Button
              ref={cancelarRef}
              variante="secundario"
              aria-disabled={enviando || undefined}
              onClick={() => cambiar(false)}
            >
              {textoCancelar}
            </Button>
            {sinConfirmar ? null : (
              <Button
                variante={peligro ? 'peligro-lleno' : 'principal'}
                cargando={enviando}
                textoCargando={textoConfirmando}
                onClick={confirmar}
              >
                {textoConfirmar}
              </Button>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
