import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { DURACION_AVISO_MS } from './contexto.js';
import styles from './Toast.module.css';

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
 * - Se cierra con el botón «Cerrar aviso» o con Esc cuando el foco está adentro. Si se cierra con el foco adentro,
 *   el foco vuelve a donde estaba antes de entrar al aviso (o al <main> si eso ya no existe).
 *
 * @param {object} props
 * @param {string} props.texto Qué pasó, en pasado y en palabras: «Postulación enviada».
 * @param {number | null} [props.duracion] Milisegundos en pantalla. `null`: no se cierra solo (solo para /catalogo).
 * @param {() => void} [props.onCerrar] Se llama al vencer el tiempo o al cerrarlo a mano.
 */
export default function Toast({ texto, duracion = DURACION_AVISO_MS, onCerrar }) {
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

  function alTeclear(evento) {
    if (evento.key !== 'Escape') return;
    evento.stopPropagation();
    cerrar();
  }

  return (
    <div
      ref={raizRef}
      className={styles.toast}
      onFocus={alEntrarFoco}
      onBlur={alSalirFoco}
      onPointerEnter={() => setPuntero(true)}
      onPointerLeave={() => setPuntero(false)}
      onKeyDown={alTeclear}
    >
      <p className={styles.texto}>{texto}</p>
      <button type="button" className={styles.cerrar} aria-label="Cerrar aviso" onClick={cerrar}>
        {/* Ícono provisorio hasta que exista Icon (D21). */}
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
    </div>
  );
}
