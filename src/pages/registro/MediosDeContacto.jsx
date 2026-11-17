import { useState } from 'react';
import { useController, useFormContext } from 'react-hook-form';
import Checkbox from '../../components/Checkbox/Checkbox.jsx';
import Field from '../../components/Field/Field.jsx';
import { TipoMedioDeContacto } from '../../lib/enums.js';
import { useRegistro } from './contexto.js';
import { CAMPO_DE_MEDIO } from './reglas.js';
import styles from './Registro.module.css';

const AYUDA_TELEFONO = 'Con código de área, por ejemplo +54 9 11 2332-4212.';

// Los tres medios fijos (decisión 58), en el orden en que se ven. `nombre` completa el nombre accesible de su casilla
// «Es mi medio preferido»; `sinDato` es el aviso si se la marca con el campo vacío y `yaNo`, lo que se anuncia si se
// borra el dato del medio preferido y la casilla se desmarca
const MEDIOS = [
  {
    tipo: TipoMedioDeContacto.EMAIL,
    etiqueta: 'Email de contacto',
    nombre: 'email',
    sinDato: 'Para que el email sea tu medio preferido, primero escribilo en el campo.',
    yaNo: 'El email ya no es tu medio preferido: el campo quedó vacío.',
    props: { type: 'email', autoComplete: 'email' },
  },
  {
    tipo: TipoMedioDeContacto.WHATSAPP,
    etiqueta: 'WhatsApp',
    nombre: 'WhatsApp',
    sinDato: 'Para que WhatsApp sea tu medio preferido, primero escribí el número en el campo.',
    yaNo: 'WhatsApp ya no es tu medio preferido: el campo quedó vacío.',
    ayuda: AYUDA_TELEFONO,
    props: { type: 'tel', inputMode: 'tel', autoComplete: 'tel' },
  },
  {
    tipo: TipoMedioDeContacto.SMS,
    etiqueta: 'Teléfono para SMS',
    nombre: 'SMS',
    sinDato: 'Para que el SMS sea tu medio preferido, primero escribí el número en el campo.',
    yaNo: 'El SMS ya no es tu medio preferido: el campo quedó vacío.',
    ayuda: AYUDA_TELEFONO,
    props: { type: 'tel', inputMode: 'tel', autoComplete: 'tel' },
  },
];

// Una ayuda y, si hay, la nota de un medio repetido que se quita al guardar: las dos se leen con el campo
const conNota = (ayuda, nota) => [ayuda, nota].filter(Boolean).join(' ') || undefined;

/**
 * Los tres medios de contacto fijos, cada uno con su casilla «Es mi medio preferido» debajo. Lo dibuja el paso 2 de
 * quien colabora, así que vale igual para el registro y para Mi perfil.
 *
 * - El valor sigue siendo un solo campo, `medioPreferido` (el tipo del medio, o '' sin preferencia): el pedido a la
 *   API no cambia. Marcar una casilla desmarca la anterior; tocar la marcada la desmarca y queda sin preferencia.
 * - Solo se puede preferir un medio cargado. La casilla no se deshabilita (un control deshabilitado no recibe el foco
 *   ni dice por qué): si se marca con el campo vacío, queda sin marcar y el aviso dice qué falta. Junto a la casilla
 *   va como ayuda y no como error (no la deja aria-invalid: no hay nada mal escrito), y se anuncia una sola vez, por
 *   la región viva, porque el foco queda en la casilla. Cada intento dibuja un nodo nuevo en la región (`key`), así
 *   tocarla otra vez lo vuelve a decir. Si se borra el dato del medio preferido, la casilla se desmarca y la misma
 *   región lo dice («WhatsApp ya no es tu medio preferido: el campo quedó vacío.»).
 * - La regla de reglas.js («El medio preferido tiene que ser uno de los que cargaste.») sigue: su error se ve en la
 *   casilla marcada, que también recibe el foco desde el resumen de errores.
 */
export default function MediosDeContacto() {
  const { idDe, avisosDeMedios = {} } = useRegistro();
  const {
    register,
    control,
    getValues,
    formState: { errors },
  } = useFormContext();
  const { field: preferido, fieldState } = useController({ control, name: 'medioPreferido' });
  // El medio que se quiso preferir sin dato; el aviso se va al escribir el dato o al marcar otro
  const [sinDato, setSinDato] = useState(null);
  // { texto, vez }: lo que dice la región viva. `vez` cambia la key del nodo, así el mismo texto se vuelve a anunciar
  const [anuncio, setAnuncio] = useState(null);
  const anunciar = (texto) => setAnuncio((anterior) => ({ texto, vez: (anterior?.vez ?? 0) + 1 }));
  const olvidarSinDato = () => {
    setSinDato(null);
    setAnuncio(null);
  };

  // La casilla que recibe el foco del error: la marcada o, sin preferencia, la primera
  const tipoConFoco = preferido.value || MEDIOS[0].tipo;

  const alCambiarCasilla = (tipo) => (evento) => {
    if (!evento.target.checked) {
      olvidarSinDato();
      preferido.onChange('');
      return;
    }
    if (!getValues(CAMPO_DE_MEDIO[tipo])?.trim()) {
      // No queda marcada: el valor no cambia y la casilla sigue controlada por `medioPreferido`
      setSinDato(tipo);
      anunciar(MEDIOS.find((medio) => medio.tipo === tipo).sinDato);
      return;
    }
    olvidarSinDato();
    preferido.onChange(tipo);
  };

  return (
    <>
      {MEDIOS.map((medio) => {
        const campo = CAMPO_DE_MEDIO[medio.tipo];
        const esPreferido = preferido.value === medio.tipo;
        const error = esPreferido ? fieldState.error?.message : undefined;
        return (
          <div key={medio.tipo} className={styles.medio}>
            <Field
              id={idDe(campo)}
              etiqueta={medio.etiqueta}
              opcional
              {...medio.props}
              ayuda={conNota(medio.ayuda, avisosDeMedios[campo])}
              {...register(campo, {
                onChange: (evento) => {
                  const conDato = Boolean(evento.target.value.trim());
                  if (conDato && sinDato === medio.tipo) olvidarSinDato();
                  // El «ya no es tu medio preferido» deja de valer en cuanto vuelve a tener dato
                  if (conDato && anuncio?.texto === medio.yaNo) setAnuncio(null);
                  if (!conDato && getValues('medioPreferido') === medio.tipo) {
                    preferido.onChange('');
                    anunciar(medio.yaNo);
                  }
                },
              })}
              error={errors[campo]?.message}
            />
            <Checkbox
              id={medio.tipo === tipoConFoco ? idDe('medioPreferido') : undefined}
              ref={medio.tipo === tipoConFoco ? preferido.ref : undefined}
              etiqueta={
                <>
                  Es mi medio preferido
                  <span className="visually-hidden">: {medio.nombre}</span>
                </>
              }
              checked={esPreferido}
              onChange={alCambiarCasilla(medio.tipo)}
              onBlur={preferido.onBlur}
              ayuda={sinDato === medio.tipo ? medio.sinDato : undefined}
              error={error || undefined}
            />
          </div>
        );
      })}
      <p role="status" className="visually-hidden">
        {anuncio ? <span key={anuncio.vez}>{anuncio.texto}</span> : null}
      </p>
    </>
  );
}
