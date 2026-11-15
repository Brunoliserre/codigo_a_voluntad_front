import { useAnatomia } from '../Field/anatomia.js';
import { Ayuda, Etiqueta, MensajeError } from '../Field/PartesCampo.jsx';
import controles from '../Field/controles.module.css';
import styles from './Select.module.css';

/**
 * Lista desplegable con la misma anatomía que Field: etiqueta visible arriba, <select> nativo, ayuda debajo y error
 * junto al campo, enlazados con aria-describedby. Es el <select> del navegador: el teclado (flechas, letras, Enter,
 * Esc) y el selector del celular salen gratis y accesibles.
 *
 * Las opciones llegan por la prop `opciones` o como `children` (<option> y <optgroup> comunes):
 *   <Select etiqueta="Tipo de colectivo" opciones={opciones(TipoColectivo)} />
 *   <Select etiqueta="Provincia" opciones={[{ valor: 'SF', rotulo: 'Santa Fe' }]} />
 *   <Select etiqueta="Medio preferido"><option value="EMAIL">Email</option></Select>
 *
 * Props
 * - `etiqueta`   (obligatoria) el texto del <label>.
 * - `opciones`   lista de `{ valor, rotulo, deshabilitada? }`, la forma de `opciones(Enum)` de lib/enums.js. También
 *                acepta `etiqueta` en lugar de `rotulo` (`{ valor: 'SF', etiqueta: 'Santa Fe' }`). Se dibujan antes que
 *                los `children`.
 * - `placeholder` texto de la primera opción, sin valor («Elegí una provincia»). Sirve para que el campo arranque
 *                sin elegir. Con `required` obliga a elegir otra. No reemplaza a la etiqueta.
 * - `ayuda`, `error`, `required`, `opcional`, `id`, `className`, `ref`: igual que en Field. `error` marca el campo
 *                aria-invalid y se enlaza con aria-describedby junto con la ayuda.
 * - El resto de las props va al <select> (name, value, defaultValue, onChange, disabled, autoComplete…).
 *
 * Con react-hook-form, igual que Field:
 *   <Select etiqueta="Provincia" placeholder="Elegí una provincia" opciones={provincias} required
 *           {...register('provincia', { required: 'Elegí una provincia.' })} error={errors.provincia?.message} />
 */
export default function Select({
  etiqueta,
  opciones = [],
  placeholder,
  ayuda,
  error,
  required,
  opcional,
  id,
  className,
  ref,
  children,
  'aria-describedby': describedby,
  ...rest
}) {
  const campo = useAnatomia({ id, ayuda, error, describedby });

  if (import.meta.env.DEV && !etiqueta) {
    console.warn('Select: falta `etiqueta`. Un desplegable sin etiqueta visible no se entiende.');
  }

  return (
    <div className={[styles.campo, className].filter(Boolean).join(' ')}>
      <Etiqueta htmlFor={campo.id} required={required} opcional={opcional}>
        {etiqueta}
      </Etiqueta>
      <select
        {...rest}
        ref={ref}
        id={campo.id}
        required={required}
        aria-describedby={campo.describedby}
        aria-invalid={campo.invalido}
        className={`${controles.control} ${controles.select}`}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {opciones.map((opcion) => (
          <option key={opcion.valor} value={opcion.valor} disabled={opcion.deshabilitada}>
            {opcion.rotulo ?? opcion.etiqueta}
          </option>
        ))}
        {children}
      </select>
      {ayuda && <Ayuda id={campo.idAyuda}>{ayuda}</Ayuda>}
      {error && <MensajeError id={campo.idError}>{error}</MensajeError>}
    </div>
  );
}
