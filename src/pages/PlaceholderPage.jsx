import useTituloDocumento from '../layout/useTituloDocumento.js';
import styles from './PlaceholderPage.module.css';

/**
 * Página provisoria de una ruta (N-107): el <h1> con el nombre de la pantalla, para qué sirve y quién la construye.
 * No muestra datos: cada pantalla la reemplaza por la suya en su ítem. Pone el título de la pestaña.
 *
 * Props
 * - `titulo`        nombre de la pantalla: el <h1> y el título de la pestaña.
 * - `tituloPestana` título de la pestaña, si no es el mismo que el <h1>. Vacío deja solo el nombre del sitio.
 * - `descripcion`   una línea: para qué sirve la pantalla.
 * - `responsable`   'Nico' | 'Tomás' | 'Bruno'.
 * - `item`          ítem o ficha donde está la pantalla, por ejemplo 'N-205' o 'ficha de N-114'.
 * - `children`      lo que va debajo (una SectionNav, por ejemplo).
 */
export default function PlaceholderPage({
  titulo,
  tituloPestana = titulo,
  descripcion,
  responsable,
  item,
  children,
}) {
  useTituloDocumento(tituloPestana);
  return (
    <>
      <h1 className={styles.titulo}>{titulo}</h1>
      <p>{descripcion}</p>
      <p className={styles.nota}>
        Página provisoria. Pantalla de {responsable}
        {item ? ` (${item})` : ''}.
      </p>
      {children}
    </>
  );
}
