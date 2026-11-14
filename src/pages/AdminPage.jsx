import useTituloDocumento from '../layout/useTituloDocumento.js';
import styles from './PlaceholderPage.module.css';

/**
 * Inicio provisorio del rol ADMIN (/admin; decisión de Nico del 14/11/2026). Después de ingresar, una cuenta de
 * administración llega acá. Las pantallas de administración no entran en el alcance de la Entrega 3: esta página
 * solo lo dice, no muestra datos ni ofrece acciones. Pone el título de la pestaña.
 */
export default function AdminPage() {
  useTituloDocumento('Administración');
  return (
    <>
      <h1 className={styles.titulo}>Administración</h1>
      <p>Pantalla provisoria: la administración queda fuera del alcance de la Entrega 3.</p>
    </>
  );
}
