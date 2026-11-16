import { useId } from 'react';
import styles from './SelectorDeTema.module.css';
import { TEMAS, useTema } from './tema.js';

/**
 * Selector de tema (N-401, D16): grupo de botones de opción nativos «Claro», «Oscuro» y «Sistema» dentro de un
 * <fieldset> con la leyenda «Tema». Va en el pie (decisión 60 de la maqueta), así que está con y sin sesión.
 *
 * Cada cambio se aplica en el momento y se recuerda en localStorage (ver tema.js). Con el teclado: Tab llega al
 * grupo y las flechas cambian la opción, como en cualquier grupo de radios. Cada fila mide 44 px de alto o más y
 * se toca en cualquier parte.
 *
 * Props
 * - `className` va al <fieldset>.
 */
export default function SelectorDeTema({ className }) {
  const [tema, cambiarTema] = useTema();
  const nombre = useId();

  return (
    <fieldset className={[styles.grupo, className].filter(Boolean).join(' ')}>
      <legend className={styles.leyenda}>Tema</legend>
      <div className={styles.opciones}>
        {TEMAS.map((opcion) => (
          <label key={opcion.valor} className={styles.opcion}>
            <input
              type="radio"
              className={styles.marca}
              name={nombre}
              value={opcion.valor}
              checked={tema === opcion.valor}
              onChange={() => cambiarTema(opcion.valor)}
            />
            <span>{opcion.rotulo}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
