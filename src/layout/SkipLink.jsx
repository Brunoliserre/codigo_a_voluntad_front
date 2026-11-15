import styles from './SkipLink.module.css';

/**
 * «Saltar al contenido»: el primer foco de cada página. Queda fuera de la vista hasta que recibe el foco con Tab y
 * lleva el foco al contenido principal, sin pasar por la cabecera.
 *
 * No cambia el hash de la URL: en la página de proyecto el hash elige la sección (decisión 23) y un «#contenido»
 * la confundiría. Mueve el foco a mano al elemento con `destino` como id (el <main tabIndex={-1}> del Layout).
 *
 * Props
 * - `destino` id del contenido principal. Por defecto 'contenido'.
 * - `children` el texto. Por defecto «Saltar al contenido».
 * - `muestra` se ve siempre, en su lugar (solo para /catalogo).
 *
 *   <SkipLink />
 *   <main id="contenido" tabIndex={-1}>…</main>
 */
export default function SkipLink({
  destino = 'contenido',
  children = 'Saltar al contenido',
  muestra = false,
}) {
  function alTocar(evento) {
    const objetivo = document.getElementById(destino);
    if (!objetivo) return;
    evento.preventDefault();
    if (!objetivo.hasAttribute('tabindex')) objetivo.setAttribute('tabindex', '-1');
    objetivo.focus();
    objetivo.scrollIntoView?.({ block: 'start' });
  }

  return (
    <a
      className={styles.salto}
      href={`#${destino}`}
      onClick={alTocar}
      data-muestra={muestra || undefined}
    >
      {children}
    </a>
  );
}
