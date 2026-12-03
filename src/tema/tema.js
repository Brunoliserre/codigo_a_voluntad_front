import { useSyncExternalStore } from 'react';

/**
 * Tema elegido a mano (N-401, D16): «claro», «oscuro» o «sistema» (sin elección: sigue al sistema). El
 * InterruptorDeTema de la cabecera elige claro u oscuro. Ningún control de la app vuelve a «sistema»: guardarTema
 * lo acepta igual porque es el estado de partida, el que deja otra pestaña al borrar la clave y el que restauran
 * los tests.
 *
 * Cómo se aplica: con «claro» u «oscuro» se pone data-tema en <html> y las reglas de src/styles/tokens.css fijan
 * color-scheme (no se toca color-scheme en línea: en el build no funcionaría). «Sistema» es sin atributo y sin
 * clave en localStorage: sigue a prefers-color-scheme.
 *
 * Sin parpadeo: el script en línea de index.html lee la misma clave y pone el atributo antes de que cargue el CSS
 * y React. Ese script no puede importar este módulo, así que repite la clave a mano; tema.test.js comprueba que
 * index.html use CLAVE_TEMA. Si cambiás la clave, cambiala en los dos lugares.
 *
 * Si localStorage falla (modo privado, cuota, bloqueado), el tema se aplica igual en la página y no se recuerda.
 */

export const CLAVE_TEMA = 'cav-tema';

const FORZADOS = ['claro', 'oscuro'];

/** Lo guardado en localStorage, o «sistema» si no hay nada válido o localStorage tira error. */
export function leerTema() {
  try {
    const guardado = window.localStorage.getItem(CLAVE_TEMA);
    return FORZADOS.includes(guardado) ? guardado : 'sistema';
  } catch {
    return 'sistema';
  }
}

/** Pone o quita data-tema en <html>. */
export function aplicarTema(tema) {
  const raiz = document.documentElement;
  if (FORZADOS.includes(tema)) raiz.dataset.tema = tema;
  else delete raiz.dataset.tema;
}

const oyentes = new Set();
// Solo cuando localStorage no dejó guardar: la elección vive en memoria mientras dure la página.
let enMemoria = null;

function avisar() {
  for (const oyente of oyentes) oyente();
}

/** Guarda la elección (o borra la clave con «sistema»), la aplica y avisa a quien use useTema. */
export function guardarTema(tema) {
  const valor = FORZADOS.includes(tema) ? tema : 'sistema';
  try {
    if (valor === 'sistema') window.localStorage.removeItem(CLAVE_TEMA);
    else window.localStorage.setItem(CLAVE_TEMA, valor);
    enMemoria = null;
  } catch {
    enMemoria = valor;
  }
  aplicarTema(valor);
  avisar();
}

// Otra pestaña cambió el tema: se sigue la elección nueva.
function alCambiarEnOtraPestana(evento) {
  if (evento.key !== null && evento.key !== CLAVE_TEMA) return;
  enMemoria = null; // lo guardado en la otra pestaña gana sobre lo que esta no pudo guardar
  aplicarTema(leerTema());
  avisar();
}

function suscribir(oyente) {
  oyentes.add(oyente);
  if (oyentes.size === 1) window.addEventListener('storage', alCambiarEnOtraPestana);
  return () => {
    oyentes.delete(oyente);
    if (oyentes.size === 0) window.removeEventListener('storage', alCambiarEnOtraPestana);
  };
}

const instantanea = () => enMemoria ?? leerTema();

/** [tema, cambiarTema]: el tema elegido ahora y la función que lo guarda y aplica. */
export function useTema() {
  const tema = useSyncExternalStore(suscribir, instantanea, () => 'sistema');
  return [tema, guardarTema];
}

/** La misma consulta que decide el tema sin elección (el light dark de :root en tokens.css). */
export const CONSULTA_SISTEMA_OSCURO = '(prefers-color-scheme: dark)';

function consultaSistema() {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia(CONSULTA_SISTEMA_OSCURO)
    : null;
}

function suscribirAlSistema(oyente) {
  const consulta = consultaSistema();
  if (!consulta) return () => {};
  consulta.addEventListener('change', oyente);
  return () => consulta.removeEventListener('change', oyente);
}

const sistemaOscuro = () => consultaSistema()?.matches ?? false;

/** `true` si el sistema pide tema oscuro; se actualiza cuando cambia. Sin matchMedia (jsdom), `false`. */
export function useSistemaOscuro() {
  return useSyncExternalStore(suscribirAlSistema, sistemaOscuro, () => false);
}

/** `true` si la página se ve en oscuro: lo elegido o, sin elección, lo que pide el sistema. */
export function useTemaOscuro() {
  const [tema] = useTema();
  const sistema = useSistemaOscuro();
  return tema === 'sistema' ? sistema : tema === 'oscuro';
}
