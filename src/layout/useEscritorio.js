import { useSyncExternalStore } from 'react';

// Mismo quiebre que cambia la navegación en los CSS Modules (tokens.css: --medida-quiebre-medio).
const CONSULTA = '(min-width: 48em)';

function consulta() {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia(CONSULTA)
    : null;
}

function suscribir(avisar) {
  const mq = consulta();
  if (!mq) return () => {};
  mq.addEventListener('change', avisar);
  return () => mq.removeEventListener('change', avisar);
}

const leer = () => consulta()?.matches ?? false;

/**
 * `true` desde 48em (tableta y escritorio), donde la navegación va arriba y la página de proyecto muestra todas
 * sus secciones. Sin matchMedia (jsdom) devuelve `false`: el comportamiento del celular.
 */
export default function useEscritorio() {
  return useSyncExternalStore(suscribir, leer, () => false);
}
