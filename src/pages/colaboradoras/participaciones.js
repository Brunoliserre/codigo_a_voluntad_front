import { EstadoColaboracion } from '../../lib/enums.js';
import { fechaLarga } from '../../lib/formato.js';

/**
 * «Dónde participó» del perfil público (decisión 46): una lista simple, sin cantidades ni píldoras, para que no se
 * lea como un ranking. Primero las actuales (ACEPTADA) y después las pasadas (FINALIZADA); cada grupo de la más
 * reciente a la más vieja. El backend ya manda solo las participaciones no anónimas.
 */

const porFechaDescendente = (campo) => (a, b) => (b[campo] ?? '').localeCompare(a[campo] ?? '');

/** @param {{ estado: string, fechaInicio: string | null, fechaFin: string | null }[] | undefined} colaboraciones */
export function ordenarParticipaciones(colaboraciones) {
  const lista = colaboraciones ?? [];
  const actuales = lista
    .filter((c) => c.estado === EstadoColaboracion.ACEPTADA)
    .sort(porFechaDescendente('fechaInicio'));
  const pasadas = lista
    .filter((c) => c.estado === EstadoColaboracion.FINALIZADA)
    .sort(porFechaDescendente('fechaFin'));
  return [...actuales, ...pasadas];
}

/**
 * El estado en palabras, lo que sigue al título del proyecto en el renglón:
 * «En el equipo, como Frontend · desde el 3 de marzo de 2026» o
 * «Colaboró como Backend · del 1 de febrero de 2026 al 10 de abril de 2026».
 */
export function textoDeParticipacion({ estado, perfilDescripcion, fechaInicio, fechaFin }) {
  const como = perfilDescripcion ? ` como ${perfilDescripcion}` : '';
  if (estado === EstadoColaboracion.ACEPTADA) {
    const desde = fechaInicio ? ` · desde el ${fechaLarga(fechaInicio)}` : '';
    return `En el equipo${como ? `,${como}` : ''}${desde}`;
  }
  const periodo =
    fechaInicio && fechaFin
      ? ` · del ${fechaLarga(fechaInicio)} al ${fechaLarga(fechaFin)}`
      : fechaFin
        ? ` · hasta el ${fechaLarga(fechaFin)}`
        : '';
  return `Colaboró${como}${periodo}`;
}
