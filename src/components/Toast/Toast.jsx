import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { DURACION_AVISO_MS } from './contexto.js';
import styles from './Toast.module.css';

// Mientras alguno de estos esté abierto, Esc es de ellos: el aviso no se cierra por debajo.
const SELECTOR_SUPERPUESTO =
  '[role="dialog"][data-state="open"], [role="menu"], [role="alertdialog"]';

function enfocarMain() {
  const main = document.querySelector('main');
  if (!main) return;
  if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');
  main.focus();
}

/**
 * Un aviso breve (decisión 19 de la maqueta). En las pantallas NO se usa directo: se usa `useToast().mostrar(texto)`
 * dentro de <ToastProvider>, que lo monta en la región viva. Directo sirve solo para mostrarlo quieto en /catalogo.
 *
 * - Solo confirma algo que ya pasó («Retiraste tu postulación»). Sin «Deshacer» (U2): el backend no deshace.
 * - No toma el foco al aparecer. Se va solo a los `duracion` ms; el tiempo se pausa mientras el puntero está encima o
 *   el foco está adentro, y sigue con lo que le quedaba al salir.
 * - Se cierra con el botón «Cerrar aviso» o con Esc en cualquier lugar de la página mientras el aviso está a la
 *   vista (listener en `document`, que vive lo que vive el aviso). Esc no lo cierra si hay un diálogo o un menú
 *   abierto (ellos se quedan con Esc) ni si otro ya atendió la tecla (`defaultPrevented`). Si se cierra con el foco
 *   adentro, el foco vuelve a donde estaba antes de entrar al aviso (o al <main> si eso ya no existe).
 * - El texto se anuncia por la región viva del proveedor, que lleva solo el texto: acá el botón queda afuera de esa
 *   región. Con `anunciado` el texto visible va con aria-hidden para que no se lea dos veces; sin él (el aviso
 *   quieto de /catalogo, que no tiene región viva) el texto se lee normal.
 *
 * @param {object} props
 * @param {string} props.texto Qué pasó, en pasado y en palabras: «Postulación enviada».
 * @param {number | null} [props.duracion] Milisegundos en pantalla. `null`: no se cierra solo (solo para /catalogo).
 * @param {() => void} [props.onCerrar] Se llama al vencer el tiempo o al cerrarlo a mano.
 * @param {boolean} [props.anunciado] Otro elemento (la región viva del proveedor) ya anuncia el texto: se oculta a
 *   los lectores la copia visible.
 */
export default function Toast({
  texto,
  duracion = DURACION_AVISO_MS,
  onCerrar,
  anunciado = false,
}) {
  const raizRef = useRef(null);
  const origenFocoRef = useRef(null);
  const restanteRef = useRef(duracion);
  const [puntero, setPuntero] = useState(false);
  const [foco, setFoco] = useState(false);
  const pausado = puntero || foco;

  function cerrar() {
    const raiz = raizRef.current;
    if (raiz && raiz.contains(document.activeElement)) {
      const origen = origenFocoRef.current;
      if (origen && origen.isConnected) origen.focus();
      else enfocarMain();
    }
    onCerrar?.();
  }

  const alVencer = useEffectEvent(cerrar);

  const alEscape = useEffectEvent((evento) => {
    if (evento.key !== 'Escape' || evento.defaultPrevented) return;
    if (document.querySelector(SELECTOR_SUPERPUESTO)) return;
    cerrar();
  });

  useEffect(() => {
    document.addEventListener('keydown', alEscape);
    return () => document.removeEventListener('keydown', alEscape);
  }, []);

  useEffect(() => {
    if (duracion == null || pausado) return undefined;
    const inicio = Date.now();
    const temporizador = setTimeout(alVencer, Math.max(restanteRef.current, 0));
    return () => {
      clearTimeout(temporizador);
      restanteRef.current -= Date.now() - inicio;
    };
  }, [duracion, pausado]);

  function alEntrarFoco(evento) {
    if (evento.currentTarget.contains(evento.relatedTarget)) return;
    origenFocoRef.current = evento.relatedTarget;
    setFoco(true);
  }

  function alSalirFoco(evento) {
    if (evento.currentTarget.contains(evento.relatedTarget)) return;
    setFoco(false);
  }

  return (
    <div
      ref={raizRef}
      className={styles.toast}
      data-aviso
      onFocus={alEntrarFoco}
      onBlur={alSalirFoco}
      onPointerEnter={() => setPuntero(true)}
      onPointerLeave={() => setPuntero(false)}
    >
      <p className={styles.texto} aria-hidden={anunciado ? 'true' : undefined}>
        {texto}
      </p>
      <button type="button" className={styles.cerrar} aria-label="Cerrar aviso" onClick={cerrar}>
        {/* Ícono provisorio hasta que exista Icon (D21). */}
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
    </div>
  );
}
