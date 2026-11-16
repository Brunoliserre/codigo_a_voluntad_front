import { useRef } from 'react';
import Button from '../Button/Button.jsx';
import styles from './FilterBar.module.css';

/**
 * Fila de chips de filtro con «Limpiar filtros» al final (`.filtros-chips` de Explorar en la maqueta).
 *
 * - Es un grupo (role="group") con nombre: por defecto, «Filtros».
 * - «Limpiar filtros» se ve solo con algún filtro activo (`hayFiltrosActivos`, decisión 10). Al tocarlo llama a
 *   `onLimpiarFiltros` y, como el botón desaparece, el foco pasa al primer chip.
 * - En el celular (por debajo de 30em) los chips no se parten: la fila se desliza de costado, como en la maqueta.
 *   Desde 30em la fila se parte en líneas si no entra (con el texto al 200 % los em cuentan el doble, así que una
 *   pantalla de 1280 px mide 40em y ninguna etiqueta queda cortada en un borde sin barra para llegar a ella).
 * - Al enfocar un control con el teclado (:focus-visible, no con el clic ni con el foco programático), la fila que
 *   se desliza lo trae a la vista entero: el navegador no mueve la fila si el control ya asoma un poco por el borde, y
 *   quedaba enfocado casi todo fuera de la pantalla.
 * - Decisión 10: en el celular la maqueta pone «Limpiar filtros» debajo del contador de resultados, porque al final de
 *   la fila queda fuera de la pantalla (son dos botones en el HTML, uno por ancho). Ese contador es de la pantalla:
 *   con `limpiarEnCelular={false}` el botón de la barra se oculta por debajo de 48em (display:none: ni se ve ni lo
 *   oye el lector, así que nunca hay dos a la vez) y la pantalla dibuja el suyo debajo del contador, con el mismo
 *   texto. Desde 48em el de la barra se ve igual.
 *
 * La barra no conoce los filtros ni la URL: la pantalla decide qué hay activo y qué limpiar (N-202).
 *
 * @param {object} props
 * @param {import('react').ReactNode} props.children Los FilterChip (u otros controles de filtro).
 * @param {boolean} [props.hayFiltrosActivos] Muestra «Limpiar filtros».
 * @param {() => void} [props.onLimpiarFiltros] Quita todos los filtros.
 * @param {string} [props.etiqueta] Nombre del grupo. Por defecto, «Filtros».
 * @param {string} [props.textoLimpiar] Por defecto, «Limpiar filtros».
 * @param {boolean} [props.limpiarEnCelular] true (por defecto): «Limpiar filtros» también se ve al final de la fila en
 *   el celular. false: solo desde 48em; en el celular lo pone la pantalla debajo del contador (decisión 10).
 * @param {string} [props.className] Va al grupo.
 */
export default function FilterBar({
  children,
  hayFiltrosActivos = false,
  onLimpiarFiltros,
  etiqueta = 'Filtros',
  textoLimpiar = 'Limpiar filtros',
  limpiarEnCelular = true,
  className,
}) {
  const grupoRef = useRef(null);

  function limpiar() {
    onLimpiarFiltros?.();
    const primero = grupoRef.current?.querySelector('button, input, select');
    primero?.focus();
  }

  // Si el navegador no entiende :focus-visible, matches lanza: se cuenta como foco de teclado (lo seguro es traerlo).
  function esFocoDeTeclado(elemento) {
    try {
      return elemento.matches(':focus-visible');
    } catch {
      return true;
    }
  }

  // El portal del desplegable también manda sus eventos de foco hasta acá (React los sube por el árbol de
  // componentes): solo importan los controles que están dentro de la fila.
  function traerALaVista(evento) {
    const destino = evento.target;
    if (!grupoRef.current?.contains(destino)) return;
    if (!esFocoDeTeclado(destino)) return;
    // La casilla se trae con su etiqueta: el control es la fila entera, no solo el cuadrito.
    const caja = destino.closest('label') ?? destino;
    caja.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }

  return (
    <div
      ref={grupoRef}
      onFocus={traerALaVista}
      role="group"
      aria-label={etiqueta}
      className={[styles.fila, className].filter(Boolean).join(' ')}
    >
      {children}
      {hayFiltrosActivos && (
        <Button
          variante="sutil"
          tamano="chico"
          className={limpiarEnCelular ? undefined : styles.limpiarSoloEscritorio}
          data-solo-escritorio={limpiarEnCelular ? undefined : ''}
          onClick={limpiar}
        >
          {textoLimpiar}
        </Button>
      )}
    </div>
  );
}
