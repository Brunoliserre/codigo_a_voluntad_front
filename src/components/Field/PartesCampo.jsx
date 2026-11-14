import styles from './PartesCampo.module.css';

/**
 * Las piezas de texto de un campo de formulario. Las usan Field, Select y Checkbox; no se usan sueltas en las
 * pantallas.
 */

/** «(obligatorio)» o «(opcional)», en palabras y a la vista. Para el lector de pantalla ya lo dice `required`. */
export function Marca({ required, opcional }) {
  if (required) {
    return (
      <span className={styles.marca} aria-hidden="true">
        {' '}
        (obligatorio)
      </span>
    );
  }
  if (opcional) return <span className={styles.marca}> (opcional)</span>;
  return null;
}

/** Etiqueta visible, siempre arriba del control y enlazada a él. */
export function Etiqueta({ htmlFor, required, opcional, children }) {
  return (
    <label htmlFor={htmlFor} className={styles.etiqueta}>
      {children}
      <Marca required={required} opcional={opcional} />
    </label>
  );
}

/** Ayuda debajo del control: qué se espera o para qué se usa el dato. */
export function Ayuda({ id, className, children }) {
  return (
    <p id={id} className={[styles.ayuda, className].filter(Boolean).join(' ')}>
      {children}
    </p>
  );
}

/**
 * Error junto al control. Lleva «✕» y «Error:» además del color, así que el color nunca es la única señal.
 * No es una región viva: el error se descubre porque el control queda aria-invalid con el error en su descripción,
 * y la pantalla lleva el foco al primer campo con error al enviar.
 */
export function MensajeError({ id, className, children }) {
  return (
    <p id={id} className={[styles.error, className].filter(Boolean).join(' ')}>
      <span aria-hidden="true">✕</span> <span className="visually-hidden">Error:</span> {children}
    </p>
  );
}
