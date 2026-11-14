import { useState } from 'react';
import Button from '../Button/Button.jsx';
import Icon from '../Icon/Icon.jsx';
import { useAnatomia } from './anatomia.js';
import { Ayuda, Etiqueta, MensajeError } from './PartesCampo.jsx';
import controles from './controles.module.css';
import styles from './Field.module.css';

/**
 * Campo de texto con su anatomía completa: etiqueta visible arriba, el control, la ayuda debajo y el error junto al
 * campo. Cubre input de texto, email, password, number, tel, search y el texto largo (<textarea>).
 *
 * La etiqueta es un <label> enlazado por id (se genera con useId si no viene `id`). La ayuda y el error se enlazan
 * con aria-describedby, en ese orden, y con error el control queda aria-invalid="true". El placeholder tiene su propio
 * token de color (U10) y no reemplaza a la etiqueta: nunca pongas la instrucción solo ahí.
 *
 * Props
 * - `etiqueta`  (obligatoria) el texto del <label>.
 * - `ayuda`     qué se espera o para qué se usa el dato («Con este email vas a ingresar.»).
 * - `error`     el mensaje de error, en palabras simples y con cómo arreglarlo. Sin texto no hay error. Mostralo
 *               cuando la validación falle (al enviar o al salir del campo) y quitalo cuando se corrija.
 * - `required`  campo obligatorio: pone `required` en el control y agrega «(obligatorio)» a la etiqueta, a la vista
 *               y en palabras (no un asterisco). El lector de pantalla lo anuncia por `required`.
 * - `opcional`  agrega «(opcional)» a la etiqueta. Se usa en lugar de `required` en los formularios donde casi todo
 *               es obligatorio y lo raro es lo opcional (el registro).
 * - `type`      'text' (por defecto) | 'email' | 'password' | 'number' | 'tel' | 'search' | …
 * - `multilinea` dibuja un <textarea> en lugar de un <input> (texto largo: presentación, descripción). Elegimos esto
 *               y no un TextArea aparte para que la anatomía sea una sola; el alto inicial lo da `rows`.
 * - `conBotonMostrar` solo con type="password": agrega el botón «Mostrar contraseña» (por defecto sí). Dice su
 *               estado con aria-pressed y con un tilde, no solo con el color.
 * - `id`        opcional; si no viene se genera uno. La ayuda y el error derivan de él.
 * - `className` va al contenedor. `ref` y el resto de las props van al control (name, value, onChange, onBlur,
 *               autoComplete, maxLength, inputMode, disabled, readOnly, placeholder…).
 *
 * Con react-hook-form: `ref` es una prop común (React 19), así que alcanza con
 *   const { register, formState: { errors } } = useForm();
 *   <Field etiqueta="Email" type="email" required {...register('email')} error={errors.email?.message} />
 *
 * Ejemplo
 *   <Field etiqueta="Email" type="email" required ayuda="Con este email vas a ingresar."
 *          error="Revisá el email: falta el dominio, por ejemplo @ejemplo.org." />
 */
export default function Field({
  etiqueta,
  ayuda,
  error,
  required,
  opcional,
  type = 'text',
  multilinea = false,
  conBotonMostrar = true,
  id,
  className,
  ref,
  'aria-describedby': describedby,
  ...rest
}) {
  const [verClave, setVerClave] = useState(false);
  const campo = useAnatomia({ id, ayuda, error, describedby });

  if (import.meta.env.DEV && !etiqueta) {
    console.warn('Field: falta `etiqueta`. El placeholder no reemplaza a la etiqueta visible.');
  }

  const conMostrar = !multilinea && type === 'password' && conBotonMostrar;
  const propsControl = {
    ...rest,
    ref,
    id: campo.id,
    required,
    'aria-describedby': campo.describedby,
    'aria-invalid': campo.invalido,
  };

  const control = multilinea ? (
    <textarea {...propsControl} className={`${controles.control} ${controles.multilinea}`} />
  ) : (
    <input
      {...propsControl}
      type={conMostrar && verClave ? 'text' : type}
      className={controles.control}
    />
  );

  return (
    <div className={[styles.campo, className].filter(Boolean).join(' ')}>
      <Etiqueta htmlFor={campo.id} required={required} opcional={opcional}>
        {etiqueta}
      </Etiqueta>
      {conMostrar ? (
        <div className={styles.fila}>
          {control}
          <Button
            variante="contorno"
            className={styles.mostrar}
            aria-pressed={verClave}
            aria-controls={campo.id}
            icono={verClave ? <Icon nombre="check" /> : undefined}
            onClick={() => setVerClave((visible) => !visible)}
          >
            Mostrar <span className="visually-hidden">contraseña</span>
          </Button>
        </div>
      ) : (
        control
      )}
      {ayuda && <Ayuda id={campo.idAyuda}>{ayuda}</Ayuda>}
      {error && <MensajeError id={campo.idError}>{error}</MensajeError>}
    </div>
  );
}
