import styles from './Logo.module.css';

/**
 * Logo de la maqueta: llaves de código y un punto, en un círculo verde. Lo usan la marca de la cabecera (Header) y la
 * del pie (Footer). Decorativo: el enlace que lo lleva dice «Código a Voluntad».
 */
export default function Logo() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false" className={styles.logo}>
      <path
        className={styles.trazo}
        d="M11 10l-5 6 5 6M21 10l5 6-5 6M18 8l-4 16"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle className={styles.punto} cx="27" cy="5" r="3" />
    </svg>
  );
}
