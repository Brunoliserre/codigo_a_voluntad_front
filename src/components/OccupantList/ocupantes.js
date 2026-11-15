// Reglas de OccupantList que no dependen de React: cómo se llama quien ocupa un lugar y qué dice su meta.

import { fechaLarga } from '../../lib/formato.js';

// D7: una colaboración anónima ocupa su lugar sin decir quién es.
export const NOMBRE_ANONIMA = 'Persona anónima';
// El backend siempre manda un nombre visible, pero no se muestra un hueco si falta.
export const NOMBRE_DESCONOCIDO = 'Persona del equipo';

/** Nombre que se muestra: «Persona anónima» si es anónima; si falta el nombre, «Persona del equipo». */
export const nombreDe = ({ nombre, anonima }) => {
  if (anonima) return NOMBRE_ANONIMA;
  const limpio = typeof nombre === 'string' ? nombre.trim() : '';
  return limpio || NOMBRE_DESCONOCIDO;
};

/** «En el equipo desde el 2 de marzo de 2026»; sin fecha válida, null (no se inventa una). */
export function textoDeOcupante({ desde }) {
  const fecha = fechaLarga(desde);
  return fecha ? `En el equipo desde el ${fecha}` : null;
}

/** «Participó del ‹fecha› al ‹fecha›», «Participó hasta el ‹fecha›» o «Participó en el proyecto». */
export function textoDeParticipacion({ desde, hasta }) {
  const inicio = fechaLarga(desde);
  const fin = fechaLarga(hasta);
  if (inicio && fin) return `Participó del ${inicio} al ${fin}`;
  if (fin) return `Participó hasta el ${fin}`;
  return 'Participó en el proyecto';
}
