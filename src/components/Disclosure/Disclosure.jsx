import styles from './Disclosure.module.css';

/**
 * Desplegable de «Ver más» (lineamientos, sección 3, patrón Expansion panel). Es un `<details>`/`<summary>`
 * nativo: el navegador resuelve el teclado (Enter y Espacio abren y cierran), el estado abierto o cerrado para
 * los lectores de pantalla y la búsqueda dentro del contenido plegado. No hace falta ARIA.
 *
 * El `<summary>` mide 48 px de alto como mínimo y lleva un ícono de flecha que gira al abrir: el estado se ve por
 * la forma, no solo por el color.
 *
 * Props:
 * - `titulo` (obligatorio): lo que dice el `<summary>`. Dice qué se va a ver, no «Ver más» a secas:
 *   «De qué se trata, horarios y enlaces».
 * - `abiertoInicial`: si arranca abierto. Por defecto `false`. Después manda la persona: no es un componente
 *   controlado.
 * - `onToggle`: se llama con `true` o `false` cuando la persona abre o cierra.
 * - `children`: el contenido plegado.
 *
 * @example
 * <Disclosure titulo="De qué se trata, horarios y enlaces">
 *   <p>El equipo se reúne por videollamada los jueves a las 19 h.</p>
 * </Disclosure>
 */
export default function Disclosure({ titulo, abiertoInicial = false, onToggle, children }) {
  return (
    <details
      className={styles.disclosure}
      open={abiertoInicial}
      onToggle={onToggle ? (evento) => onToggle(evento.currentTarget.open) : undefined}
    >
      <summary className={styles.titulo}>
        <span className={styles.texto}>{titulo}</span>
      </summary>
      <div className={styles.panel}>{children}</div>
    </details>
  );
}
