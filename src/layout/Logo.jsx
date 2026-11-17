import styles from './Logo.module.css';

/**
 * Logo de la maqueta, «la barra que brota» (decisión 92): la barra / del código es el tallo, con la hoja verde arriba
 * y la mostaza abajo, como en la ilustración de la portada. Es el mismo dibujo de `public/favicon.svg`, pero suelto
 * (sin ficha) y con colores por tokens. Lo usan la marca de la cabecera (Header) y la del pie (Footer). Decorativo: el
 * enlace que lo lleva dice «Código a Voluntad».
 */
export default function Logo() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false" className={styles.logo}>
      <path className={styles.tallo} d="M21 3.5 11 28.5" strokeWidth="3" strokeLinecap="round" />
      <path
        className={styles.hojaVerde}
        d="M17.9 11.5C12 14.5 5.5 12 2.5 4.5 9.5 2.5 15.5 5 17.9 11.5z"
      />
      <path
        className={styles.hojaApoyo}
        d="M14.1 20.5c6-3 12.5-.5 15.4 6.5-7 2.5-13-.3-15.4-6.5z"
      />
    </svg>
  );
}
