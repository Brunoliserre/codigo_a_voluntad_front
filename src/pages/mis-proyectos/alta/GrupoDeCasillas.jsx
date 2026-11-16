import { useId } from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import Checkbox from '../../../components/Checkbox/Checkbox.jsx';
import { Ayuda, Marca, MensajeError } from '../../../components/Field/PartesCampo.jsx';
import styles from './NewProject.module.css';

/**
 * Un grupo de casillas (modalidades, habilidades) con su <fieldset> y su <legend>: el valor del campo es la lista de
 * los `valor` marcados. Va dentro de un <FormProvider>.
 *
 * El error se dibuja debajo del grupo, enlazado con aria-describedby, y no depende solo del color. El foco de
 * `setFocus(name)` va a la primera casilla, así un resumen de errores puede llevar hasta acá.
 *
 * @param {object} props
 * @param {string} props.name Nombre del campo, por ejemplo `perfiles.0.modalidades`.
 * @param {string} props.leyenda Qué se elige: «Modalidad», «Habilidades requeridas».
 * @param {{ valor: string, rotulo: string }[]} props.opciones
 * @param {string} [props.ayuda]
 * @param {string} [props.error]
 * @param {boolean} [props.required] Agrega «(obligatorio)» a la leyenda, a la vista.
 */
export default function GrupoDeCasillas({ name, leyenda, opciones, ayuda, error, required }) {
  const { control } = useFormContext();
  const id = useId();
  const idAyuda = ayuda ? `${id}-ayuda` : undefined;
  const idError = error ? `${id}-error` : undefined;
  const describedby = [idAyuda, idError].filter(Boolean).join(' ') || undefined;

  return (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <fieldset className={styles.grupo} aria-describedby={describedby}>
          <legend className={styles.leyenda}>
            {leyenda}
            <Marca required={required} />
          </legend>
          {ayuda && <Ayuda id={idAyuda}>{ayuda}</Ayuda>}
          <div className={styles.opciones}>
            {opciones.map((opcion, posicion) => {
              const marcada = field.value.includes(opcion.valor);
              return (
                <Checkbox
                  key={opcion.valor}
                  ref={posicion === 0 ? field.ref : undefined}
                  name={`${name}.${opcion.valor}`}
                  etiqueta={opcion.rotulo}
                  checked={marcada}
                  onBlur={field.onBlur}
                  onChange={(evento) =>
                    field.onChange(
                      evento.target.checked
                        ? [...field.value, opcion.valor]
                        : field.value.filter((valor) => valor !== opcion.valor)
                    )
                  }
                />
              );
            })}
          </div>
          {error && <MensajeError id={idError}>{error}</MensajeError>}
        </fieldset>
      )}
    />
  );
}
