import { Link } from 'react-router-dom';
import styles from './Breadcrumbs.module.css';

/**
 * Migas de pan: dónde está la persona y cómo volver a un nivel anterior (lineamientos, sección 3).
 * Renderiza `<nav aria-label="Migas de pan">` con una `<ol>`. Los enlaces son de react-router-dom: tiene que
 * estar dentro de un Router.
 *
 * Props:
 * - `items`: `[{ texto, href }]`, de la raíz a la página actual. El último es la página donde se está: no es
 *   enlace (su `href` se ignora), lleva `aria-current="page"` y repite el título de la página. En el celular (menos
 *   de 48em) no se ve, porque el <h1> está justo debajo; sigue para los lectores de pantalla.
 *
 * Si hay menos de dos ítems no muestra nada: una sola miga no ayuda a ubicarse.
 *
 * @example
 * <Breadcrumbs
 *   items={[
 *     { texto: 'Explorar proyectos', href: '/proyectos' },
 *     { texto: 'Registro de raciones y donaciones' },
 *   ]}
 * />
 */
export default function Breadcrumbs({ items = [] }) {
  if (items.length < 2) return null;

  return (
    <nav aria-label="Migas de pan">
      <ol className={styles.migas}>
        {items.map(({ texto, href }, i) => {
          const ultimo = i === items.length - 1;
          return (
            <li key={`${i}-${texto}`} className={styles.miga}>
              {ultimo ? (
                <span aria-current="page" className={styles.actual}>
                  {texto}
                </span>
              ) : (
                <Link to={href} className={styles.enlace}>
                  {texto}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
