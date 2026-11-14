import { useRef } from 'react';
import Button from '../Button/Button.jsx';
import styles from './FilterBar.module.css';

/**
 * Fila de chips de filtro con «Limpiar filtros» al final (`.filtros-chips` de Explorar en la maqueta).
 *
 * - Es un grupo (role="group") con nombre: por defecto, «Filtros».
 * - «Limpiar filtros» se ve solo con algún filtro activo (`hayFiltrosActivos`, decisión 10). Al tocarlo llama a
 *   `onLimpiarFiltros` y, como el botón desaparece, el foco pasa al primer chip.
 * - En el celular (por debajo de 48em) los chips no se parten: la fila se desliza de costado, como en la maqueta.
 *   Desde 48em la fila se parte en líneas si no entra.
 * - Decisión 10: en el celular la maqueta pone un segundo «Limpiar filtros» debajo del contador de resultados, porque
 *   al final de la fila queda fuera de la pantalla. Ese contador es de la pantalla: el segundo botón lo pone ella.
 *
 * La barra no conoce los filtros ni la URL: la pantalla decide qué hay activo y qué limpiar (N-202).
 *
 * @param {object} props
 * @param {import('react').ReactNode} props.children Los FilterChip (u otros controles de filtro).
 * @param {boolean} [props.hayFiltrosActivos] Muestra «Limpiar filtros».
 * @param {() => void} [props.onLimpiarFiltros] Quita todos los filtros.
 * @param {string} [props.etiqueta] Nombre del grupo. Por defecto, «Filtros».
 * @param {string} [props.textoLimpiar] Por defecto, «Limpiar filtros».
 * @param {string} [props.className] Va al grupo.
 */
export default function FilterBar({
  children,
  hayFiltrosActivos = false,
  onLimpiarFiltros,
  etiqueta = 'Filtros',
  textoLimpiar = 'Limpiar filtros',
  className,
}) {
  const grupoRef = useRef(null);

  function limpiar() {
    onLimpiarFiltros?.();
    const primero = grupoRef.current?.querySelector('button, input, select');
    primero?.focus();
  }

  return (
    <div
      ref={grupoRef}
      role="group"
      aria-label={etiqueta}
      className={[styles.fila, className].filter(Boolean).join(' ')}
    >
      {children}
      {hayFiltrosActivos && (
        <Button variante="sutil" tamano="chico" onClick={limpiar}>
          {textoLimpiar}
        </Button>
      )}
    </div>
  );
}
