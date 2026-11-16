/**
 * La edición de un proyecto (ficha bruno-mis-proyectos.md, «Edición»): los valores del formulario desde el proyecto y el
 * cuerpo de PATCH /proyectos/:id con solo lo que cambió. Funciones puras, sin React.
 *
 * El PATCH acepta al menos un campo, así que «Guardar cambios» queda deshabilitado mientras no cambió nada. Un enlace
 * que se vacía se borra: se manda `null`. Los textos se comparan sin los espacios de los costados, como los guarda el
 * backend.
 */

const CAMPOS_DE_TEXTO = ['titulo', 'descripcion'];
const CAMPOS_DE_ENLACE = ['enlaceSistema', 'enlaceCodigoFuente'];

/** Los valores iniciales del formulario: los del proyecto, con los enlaces que no tiene como texto vacío. */
export const valoresDeProyecto = (proyecto) => ({
  titulo: proyecto.titulo ?? '',
  descripcion: proyecto.descripcion ?? '',
  enlaceSistema: proyecto.enlaceSistema ?? '',
  enlaceCodigoFuente: proyecto.enlaceCodigoFuente ?? '',
});

/** El cuerpo del PATCH: solo los campos que cambiaron respecto de `proyecto`. Vacío si no cambió nada. */
export function aCambios(valores, proyecto) {
  const actuales = valoresDeProyecto(proyecto);
  const cambios = {};
  for (const campo of CAMPOS_DE_TEXTO) {
    const nuevo = valores[campo].trim();
    if (nuevo !== actuales[campo].trim()) cambios[campo] = nuevo;
  }
  for (const campo of CAMPOS_DE_ENLACE) {
    const nuevo = valores[campo].trim();
    if (nuevo !== actuales[campo].trim()) cambios[campo] = nuevo === '' ? null : nuevo;
  }
  return cambios;
}

/** Si hay algo para guardar. */
export const hayCambios = (valores, proyecto) =>
  Object.keys(aCambios(valores, proyecto)).length > 0;
