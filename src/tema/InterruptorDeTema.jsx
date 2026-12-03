import { useRef, useState } from 'react';
import styles from './InterruptorDeTema.module.css';
import { useTema, useTemaOscuro } from './tema.js';

// Un arrastre de menos que esto (en px) es un toque: lo resuelve el click.
const UMBRAL_ARRASTRE = 4;
// El click que manda el navegador al soltar un arrastre llega enseguida: solo se ignora si llega dentro de este
// plazo (en ms). Uno que llega después es otro toque.
const PLAZO_CLICK_TRAS_ARRASTRE = 300;

function Sol() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="4.5" />
      <path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" />
    </svg>
  );
}

function Luna() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
    </svg>
  );
}

const entre = (minimo, valor, maximo) => Math.min(maximo, Math.max(minimo, valor));

/**
 * Interruptor de tema de la cabecera (N-401, D16; decisión 60 de la maqueta): una pastilla con un sol (claro) y una
 * luna (oscuro) y una perilla que va de un lado al otro. Es un <button role="switch"> «Modo oscuro»: marcado es
 * oscuro.
 *
 * - Sin elección guardada muestra el tema del sistema (prefers-color-scheme, y lo sigue si cambia) y no guarda
 *   nada. Al tocarlo o arrastrarlo queda fijado en claro u oscuro (tema.js) y se recuerda en
 *   este navegador; no hay un control aparte para volver a seguir al sistema (se sacó del pie a pedido de Nico).
 * - Click, Enter y Espacio alternan. La perilla también se arrastra con el dedo o el mouse: sigue al puntero dentro
 *   de la pastilla y al soltar va al lado más cercano. Un arrastre de menos de 4 px cuenta como toque; uno que
 *   vuelve a su lado no cambia nada, y el click que manda el navegador al soltar un arrastre se ignora
 *   (solo si llega dentro de 300 ms). Un segundo dedo o un botón del mouse que no es el principal no arrastran.
 * - El botón mide 44 px de alto o más (el área de toque); la pastilla, 52×28 en el celular y 60×32 desde 48em.
 *
 * Props
 * - `compactoHasta` 'celular' (por defecto: la pastilla compacta por debajo de 48em) | 'tableta' (compacta también
 *                entre 48em y 64em; la usa la cabecera con sesión para que entre en una fila desde ~853 px).
 * - `className` va al <button>.
 */
export default function InterruptorDeTema({ compactoHasta = 'celular', className }) {
  const [, cambiarTema] = useTema();
  const oscuro = useTemaOscuro();
  const pistaRef = useRef(null);
  const perillaRef = useRef(null);
  // { id, inicioX, desde, recorrido, movio } mientras hay un puntero apretado.
  const puntero = useRef(null);
  // timeStamp del pointerup que terminó un arrastre: el click que llega enseguida no alterna otra vez.
  const finDeArrastre = useRef(null);
  // { x, recorrido } mientras la perilla sigue al puntero; null en reposo.
  const [arrastre, setArrastre] = useState(null);

  // Lo que puede viajar la perilla: el ancho interno de la pastilla menos la perilla y sus dos márgenes.
  function medirRecorrido() {
    const pista = pistaRef.current;
    const perilla = perillaRef.current;
    if (!pista || !perilla) return 0;
    return Math.max(0, pista.clientWidth - perilla.offsetWidth - 2 * perilla.offsetLeft);
  }

  function alApretar(evento) {
    // Solo el botón principal y el primer dedo; mientras dura un arrastre, otro puntero no lo reemplaza.
    if (evento.button !== 0 || !evento.isPrimary || puntero.current) return;
    finDeArrastre.current = null;
    const recorrido = medirRecorrido();
    puntero.current = {
      id: evento.pointerId,
      inicioX: evento.clientX,
      desde: oscuro ? recorrido : 0,
      recorrido,
      movio: false,
    };
    evento.currentTarget.setPointerCapture?.(evento.pointerId);
  }

  function alMover(evento) {
    const p = puntero.current;
    if (!p || evento.pointerId !== p.id) return;
    const dx = evento.clientX - p.inicioX;
    if (!p.movio && Math.abs(dx) < UMBRAL_ARRASTRE) return;
    p.movio = true;
    setArrastre({ x: entre(0, p.desde + dx, p.recorrido), recorrido: p.recorrido });
  }

  function alSoltar(evento) {
    const p = puntero.current;
    if (!p || evento.pointerId !== p.id) return;
    puntero.current = null;
    if (!p.movio) return; // fue un toque: lo resuelve el click
    finDeArrastre.current = evento.timeStamp;
    setArrastre(null);
    const x = entre(0, p.desde + evento.clientX - p.inicioX, p.recorrido);
    const aOscuro = x > p.recorrido / 2;
    if (aOscuro !== oscuro) cambiarTema(aOscuro ? 'oscuro' : 'claro');
  }

  function alCancelar(evento) {
    const p = puntero.current;
    if (!p || evento.pointerId !== p.id) return;
    puntero.current = null;
    setArrastre(null);
  }

  function alTocar(evento) {
    // Al soltar un arrastre el navegador manda un click enseguida: no se alterna otra vez. Enter y Espacio (detail 0)
    // siempre alternan, y un click que llega pasado el plazo es otro toque.
    const fin = finDeArrastre.current;
    const trasArrastre =
      fin !== null && evento.detail !== 0 && evento.timeStamp - fin <= PLAZO_CLICK_TRAS_ARRASTRE;
    finDeArrastre.current = null;
    if (trasArrastre) return;
    cambiarTema(oscuro ? 'claro' : 'oscuro');
  }

  const ladoOscuro = arrastre ? arrastre.x > arrastre.recorrido / 2 : oscuro;

  return (
    <button
      type="button"
      role="switch"
      aria-checked={oscuro}
      aria-label="Modo oscuro"
      className={[styles.interruptor, className].filter(Boolean).join(' ')}
      data-compacto-hasta={compactoHasta === 'tableta' ? 'tableta' : undefined}
      data-lado={ladoOscuro ? 'oscuro' : 'claro'}
      data-arrastrando={arrastre ? true : undefined}
      onClick={alTocar}
      onPointerDown={alApretar}
      onPointerMove={alMover}
      onPointerUp={alSoltar}
      onPointerCancel={alCancelar}
      onLostPointerCapture={alCancelar}
    >
      <span ref={pistaRef} className={styles.pista}>
        <span
          ref={perillaRef}
          className={styles.perilla}
          style={arrastre ? { '--perilla-x': `${arrastre.x}px` } : undefined}
        />
        <span className={`${styles.icono} ${styles.sol}`}>
          <Sol />
        </span>
        <span className={`${styles.icono} ${styles.luna}`}>
          <Luna />
        </span>
      </span>
    </button>
  );
}
