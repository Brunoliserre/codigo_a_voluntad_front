import { useLocation } from 'react-router-dom';
import useEscritorio from './useEscritorio.js';

/**
 * Qué sección de una página de una sola ruta se ve (decisión 23): la del hash de la URL o, si el hash no es de una
 * sección, la primera. La usan SectionNav en modo 'anclas' y la pantalla que muestra las secciones (N-203).
 *
 *   const { activa, unaPorVez } = useSeccionActiva(['perfiles', 'equipo', 'avance']);
 *   <section id="equipo" hidden={unaPorVez && activa !== 'equipo'}>…</section>
 *
 * @param {string[]} ids ids de las secciones, en orden. El primero es la sección de entrada.
 * @returns {{ activa: string, desdeHash: boolean, unaPorVez: boolean }}
 *   - `activa`: id de la sección que corresponde a la URL.
 *   - `desdeHash`: el hash de la URL nombra una de las secciones (no se cayó en la primera por defecto).
 *   - `unaPorVez`: en el celular (hasta 48em) se muestra solo la sección activa, como pestañas; en escritorio,
 *     todas, con el índice de anclas.
 */
export default function useSeccionActiva(ids) {
  const { hash } = useLocation();
  const unaPorVez = !useEscritorio();
  let pedido;
  try {
    pedido = decodeURIComponent(hash.slice(1));
  } catch {
    pedido = ''; // un hash mal codificado (%E0) no es de ninguna sección
  }
  const desdeHash = ids.includes(pedido);
  return { activa: desdeHash ? pedido : ids[0], desdeHash, unaPorVez };
}
