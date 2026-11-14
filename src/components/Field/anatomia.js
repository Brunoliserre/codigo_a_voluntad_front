import { useId } from 'react';

/**
 * Lo que comparten Field, Select y Checkbox: el id del control (el que viene o uno generado con useId), los ids
 * de la ayuda y del error y los atributos que los enlazan al control.
 *
 *   const campo = useAnatomia({ id, ayuda, error, describedby });
 *   <input id={campo.id} aria-describedby={campo.describedby} aria-invalid={campo.invalido} />
 *   {ayuda && <Ayuda id={campo.idAyuda}>{ayuda}</Ayuda>}
 *   {error && <MensajeError id={campo.idError}>{error}</MensajeError>}
 *
 * aria-describedby junta, en este orden, lo que ya traía el control, la ayuda y el error. El id de la ayuda y el del
 * error solo existen mientras hay ayuda o error: nunca se apunta a algo que no está.
 */
export function useAnatomia({ id, ayuda, error, describedby }) {
  const generado = useId();
  const idControl = id ?? generado;
  const idAyuda = ayuda ? `${idControl}-ayuda` : undefined;
  const idError = error ? `${idControl}-error` : undefined;
  const ids = [describedby, idAyuda, idError].filter(Boolean).join(' ');

  return {
    id: idControl,
    idAyuda,
    idError,
    describedby: ids || undefined,
    invalido: error ? true : undefined,
  };
}
