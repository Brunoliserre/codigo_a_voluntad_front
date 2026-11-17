import { useLayoutEffect } from 'react';

/**
 * Filtros flotantes (pedido de Nico, paso 4): publica en la pantalla, en --reserva-filtros, lo que tapan arriba los
 * filtros que flotan debajo de la cabecera. Lo usan el scroll-margin-top de lo que sigue a los filtros (el foco y las
 * anclas no quedan debajo, WCAG 2.4.11) y el `top` del mapa de Explorar.
 *
 * - `contenedor` es la raíz de la pantalla: la variable va ahí y no en <html>, así cada muestra de /catalogo lleva la
 *   suya y lo que está fuera de la pantalla no la ve.
 * - `flotante` y `alternativo` son lo que puede flotar (en Explorar, el formulario en el celular y la franja entera
 *   desde 48em). Cuenta el alto del que está pegado ahora (position: sticky); si ninguno lo está (alto chico o texto
 *   grande, donde el CSS los devuelve al flujo), la reserva es 0px.
 * - Se recalcula cuando cambia el alto de lo que flota (ResizeObserver: los chips se parten, el texto crece) y al
 *   cambiar el tamaño de la ventana (el corte de alto chico cambia la posición sin cambiar el alto).
 * - Recibe nodos (refs con useState), no refs de objeto: si la pantalla se vuelve a montar (pasa por un error y
 *   vuelve), se observa el nodo nuevo.
 * - Sin ResizeObserver (jsdom) no publica nada y el CSS usa su respaldo, var(--reserva-filtros, 0px). Al desmontar,
 *   la quita.
 *
 * @param {HTMLElement | null} contenedor
 * @param {HTMLElement | null} flotante
 * @param {HTMLElement | null} [alternativo]
 */
export default function useReservaDeFiltros(contenedor, flotante, alternativo = null) {
  useLayoutEffect(() => {
    if (!contenedor || !flotante || typeof ResizeObserver === 'undefined') return undefined;
    const candidatos = [flotante, alternativo].filter(Boolean);
    const publicar = () => {
      const alto = candidatos
        .filter((nodo) => getComputedStyle(nodo).position === 'sticky')
        .reduce((mayor, nodo) => Math.max(mayor, nodo.getBoundingClientRect().height), 0);
      contenedor.style.setProperty('--reserva-filtros', `${alto}px`);
    };
    publicar();
    const observador = new ResizeObserver(publicar);
    // border-box: el relleno es parte de lo que tapa, y si cambia solo el relleno el content-box no avisa
    candidatos.forEach((nodo) => observador.observe(nodo, { box: 'border-box' }));
    window.addEventListener('resize', publicar);
    return () => {
      observador.disconnect();
      window.removeEventListener('resize', publicar);
      contenedor.style.removeProperty('--reserva-filtros');
    };
  }, [contenedor, flotante, alternativo]);
}
