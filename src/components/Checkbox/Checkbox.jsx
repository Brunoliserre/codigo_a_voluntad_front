import { useAnatomia } from '../Field/anatomia.js';
import { Ayuda, Marca, MensajeError } from '../Field/PartesCampo.jsx';
import styles from './Checkbox.module.css';

/**
 * Casilla de verificación: <input type="checkbox"> nativo con una etiqueta que también se toca para marcarla, ayuda
 * debajo y error junto al campo. Toda la fila mide 44 px de alto o más, así que es un buen objetivo táctil.
 * Se marca con el mouse, con el dedo y con Espacio.
 *
 * La ayuda y el error se enlazan con aria-describedby y, con error, la casilla queda aria-invalid="true". El error
 * dibuja además el borde de la fila y el mensaje con «✕» y «Error»: no depende solo del color.
 *
 * Props
 * - `etiqueta`  (obligatoria) el texto al lado de la casilla; puede ser un nodo React (con un enlace, por ejemplo).
 *               Decí qué pasa al marcarla: «Postularme de forma anónima».
 * - `ayuda`     texto debajo, alineado con la etiqueta.
 * - `error`     mensaje de error; sin texto no hay error.
 * - `required`  casilla obligatoria (aceptar algo): pone `required` y agrega «(obligatorio)» a la etiqueta.
 * - `opcional`  agrega «(opcional)» a la etiqueta.
 * - `id`        opcional; si no viene se genera uno.
 * - `className` va al contenedor. `ref` y el resto de las props van al <input> (name, checked, defaultChecked,
 *               onChange, disabled, value…).
 *
 * Para un grupo de casillas (pronombres, habilidades) la pantalla las pone dentro de un <fieldset> con su <legend>.
 *
 * Con react-hook-form: <Checkbox etiqueta="…" {...register('anonima')} />
 *
 * Ejemplo (D5, D8)
 *   <Checkbox etiqueta="Postularme de forma anónima"
 *             ayuda="Es opcional. Si la elegís, el colectivo no ve tu nombre hasta que te acepte." />
 */
export default function Checkbox({
  etiqueta,
  ayuda,
  error,
  required,
  opcional,
  id,
  className,
  ref,
  'aria-describedby': describedby,
  ...rest
}) {
  const campo = useAnatomia({ id, ayuda, error, describedby });

  if (import.meta.env.DEV && !etiqueta) {
    console.warn('Checkbox: falta `etiqueta`. Una casilla sin texto no se entiende.');
  }

  const clasesFila = [styles.fila, error && styles.conError, rest.disabled && styles.inactiva]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={[styles.campo, className].filter(Boolean).join(' ')}>
      <label htmlFor={campo.id} className={clasesFila}>
        <input
          {...rest}
          ref={ref}
          type="checkbox"
          id={campo.id}
          required={required}
          aria-describedby={campo.describedby}
          aria-invalid={campo.invalido}
          className={styles.casilla}
        />
        <span>
          {etiqueta}
          <Marca required={required} opcional={opcional} />
        </span>
      </label>
      {ayuda && (
        <Ayuda id={campo.idAyuda} className={styles.aparte}>
          {ayuda}
        </Ayuda>
      )}
      {error && (
        <MensajeError id={campo.idError} className={styles.aparte}>
          {error}
        </MensajeError>
      )}
    </div>
  );
}
