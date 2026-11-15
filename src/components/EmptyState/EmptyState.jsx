import { useId } from 'react';
import styles from './EmptyState.module.css';

/**
 * Estado vacío: qué significa que no haya nada y qué se puede hacer (lineamientos, sección 3).
 * Es un bloque dentro de una pantalla; no es una página (para eso está ErrorPage).
 *
 * Props:
 * - `titulo` (obligatorio): lo que pasa, en una frase. Ej.: «Todavía no te postulaste a ningún proyecto».
 * - `descripcion`: qué significa o cómo seguir. Opcional.
 * - `nivel`: nivel del encabezado, de 2 a 6. Por defecto 2: elegí el que sigue al encabezado de la sección.
 * - `children`: la acción posible (un Button, con `as={Link}` si navega). Opcional; si hay varias, van una al lado de la otra: la primera
 *   `principal` y las demás `contorno`.
 *   El botón dice qué pasa («Explorar proyectos»), no «Aceptar».
 *
 * Es una `<section>` nombrada por su título, así los lectores de pantalla la encuentran como región.
 *
 * @example
 * <EmptyState titulo="Todavía no te postulaste a ningún proyecto" descripcion="Cuando te postules, vas a ver acá cómo va cada una.">
 *   <Button as={Link} variante="principal" to="/proyectos">Explorar proyectos</Button>
 * </EmptyState>
 */
export default function EmptyState({ titulo, descripcion, nivel = 2, children }) {
  const idTitulo = useId();
  const Encabezado = `h${Math.min(6, Math.max(2, nivel))}`;

  return (
    <section className={styles.vacio} aria-labelledby={idTitulo}>
      <Encabezado id={idTitulo} className={styles.titulo}>
        {titulo}
      </Encabezado>
      {descripcion && <p className={styles.descripcion}>{descripcion}</p>}
      {children && <div className={styles.acciones}>{children}</div>}
    </section>
  );
}
