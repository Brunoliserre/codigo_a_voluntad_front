import { EstadoColaboracion } from '../../../lib/enums.js';
import { esquemaDePerfil } from '../alta/esquemaDeAlta.js';

/**
 * Lo que «Perfiles y búsquedas» calcula a partir del proyecto y del formulario de un perfil (ficha bruno-perfiles-y-cupo.md).
 * Funciones puras, sin React.
 *
 * Los valores del formulario de un perfil son los del alta (esquemaDeAlta.js): lo que escribe la persona, todo texto salvo
 * las listas. El cuerpo para la API sale de `perfilACuerpo` (agregar) o de `aCambiosDePerfil` (cambiar).
 */

/** Cuántas personas ocupan hoy un lugar del perfil: las colaboraciones ACEPTADAS del proyecto con ese `perfilId`. */
export const ocupadosDelPerfil = (proyecto, perfilId) =>
  (proyecto.colaboraciones ?? []).filter(
    (c) => c.estado === EstadoColaboracion.ACEPTADA && c.perfilId === perfilId
  ).length;

/** «El cupo no puede ser menor que las 2 personas que ya aceptaste en este perfil.» */
export const mensajeCupoMenorQueOcupados = (ocupados) =>
  ocupados === 1
    ? 'El cupo no puede ser menor que la persona que ya aceptaste en este perfil.'
    : `El cupo no puede ser menor que las ${ocupados} personas que ya aceptaste en este perfil.`;

/**
 * El esquema del formulario al editar un perfil que ya tiene gente aceptada: las reglas del alta y, además, el cupo no
 * puede ser menor que `ocupados`. El backend responde 409 CUPO_MENOR_QUE_ACEPTADAS; acá se avisa antes de enviar.
 */
export const esquemaDeEdicionDePerfil = (ocupados) =>
  esquemaDePerfil.superRefine((valores, contexto) => {
    const cupo = valores.cupo.trim();
    const esCupoValido = cupo !== '' && Number.isInteger(Number(cupo)) && Number(cupo) >= 1;
    if (ocupados > 0 && esCupoValido && Number(cupo) < ocupados) {
      contexto.addIssue({
        code: 'custom',
        path: ['cupo'],
        message: mensajeCupoMenorQueOcupados(ocupados),
      });
    }
  });

const ids = (habilidades) => (habilidades ?? []).map((h) => h.id);
const mismosElementos = (a, b) =>
  a.length === b.length && a.every((elemento) => b.includes(elemento));

/** Los valores iniciales del formulario: los de un perfil del DTO del proyecto. Un perfil sin cupo queda con el cupo vacío. */
export const valoresDePerfil = (perfil) => ({
  nombre: perfil.descripcion ?? '',
  cantidad: String(perfil.compromiso?.cantidad ?? ''),
  unidad: perfil.compromiso?.unidad,
  modalidades: [...(perfil.modalidades ?? [])],
  habilidadesRequeridasIds: ids(perfil.habilidadesRequeridas),
  habilidadesOpcionalesIds: ids(perfil.habilidadesOpcionales),
  cupo: perfil.cupo === null || perfil.cupo === undefined ? '' : String(perfil.cupo),
});

/**
 * El cuerpo de PATCH /proyectos/:id/perfiles/:perfilId: solo lo que cambió respecto de `perfil`. La dedicación va entera
 * (`compromiso` con unidad y cantidad) si cambió cualquiera de las dos; las listas se comparan sin importar el orden;
 * un cupo vaciado se manda como `null` y quita el límite. Vacío si no cambió nada.
 */
export function aCambiosDePerfil(valores, perfil) {
  const actuales = valoresDePerfil(perfil);
  const cambios = {};

  const nombre = valores.nombre.trim();
  if (nombre !== actuales.nombre.trim()) cambios.descripcion = nombre;

  const cantidad = Number(valores.cantidad);
  if (cantidad !== Number(actuales.cantidad) || valores.unidad !== actuales.unidad) {
    cambios.compromiso = { unidad: valores.unidad, cantidad };
  }

  if (!mismosElementos(valores.modalidades, actuales.modalidades)) {
    cambios.modalidades = valores.modalidades;
  }
  if (!mismosElementos(valores.habilidadesRequeridasIds, actuales.habilidadesRequeridasIds)) {
    cambios.habilidadesRequeridasIds = valores.habilidadesRequeridasIds;
  }
  if (!mismosElementos(valores.habilidadesOpcionalesIds, actuales.habilidadesOpcionalesIds)) {
    cambios.habilidadesOpcionalesIds = valores.habilidadesOpcionalesIds;
  }

  const cupo = valores.cupo.trim();
  if (cupo !== actuales.cupo.trim()) cambios.cupo = cupo === '' ? null : Number(cupo);

  return cambios;
}

export const hayCambiosDePerfil = (valores, perfil) =>
  Object.keys(aCambiosDePerfil(valores, perfil)).length > 0;

export const MOTIVOS_PARA_NO_QUITAR = Object.freeze({
  unico: 'Un proyecto necesita al menos un perfil.',
  conPostulaciones: 'Este perfil ya recibió postulaciones: no se puede quitar.',
});

/**
 * Por qué no se puede quitar un perfil, o null si se puede. Con un solo perfil es una regla del front (el backend hoy lo
 * deja). Con gente aceptada o que ya participó, el backend responde 409 PERFIL_CON_COLABORACIONES. Las postulaciones que
 * no están en el DTO (pendientes, rechazadas, canceladas) no se ven acá: ahí decide el backend al intentar quitarlo.
 */
export function motivoParaNoQuitar(proyecto, perfil) {
  if ((proyecto.perfiles ?? []).length <= 1) return MOTIVOS_PARA_NO_QUITAR.unico;
  const conColaboraciones = (proyecto.colaboraciones ?? []).some((c) => c.perfilId === perfil.id);
  return conColaboraciones ? MOTIVOS_PARA_NO_QUITAR.conPostulaciones : null;
}

/**
 * La búsqueda de un perfil (la API la tiene por perfil: cada uno se abre y se cierra por separado).
 * - `recibe`: el perfil hoy recibe postulaciones (`aceptaPostulaciones` del DTO del perfil, que mira también el estado
 *   del proyecto).
 * - `vencida`: la búsqueda está abierta pero la fecha de cierre ya pasó.
 * - `hasta`: la fecha de cierre (ISO) o null si no tiene.
 */
export function estadoDeBusqueda(perfil, ahora = new Date()) {
  const hasta = perfil.busquedaHasta ?? null;
  const vencida = Boolean(perfil.busquedaAbierta && hasta && new Date(hasta) < ahora);
  const recibe = perfil.aceptaPostulaciones ?? Boolean(perfil.busquedaAbierta && !vencida);
  return { recibe, vencida, hasta };
}

/** El cuerpo para cerrar la búsqueda. Las postulaciones pendientes siguen esperando respuesta. */
export const cuerpoParaCerrarLaBusqueda = () => ({ busquedaAbierta: false });

/**
 * El cuerpo para abrir la búsqueda, con la fecha de cierre (año-mes-día) si la hay. Sin fecha se manda `busquedaHasta: null`
 * explícito: el backend conserva la fecha anterior si no se manda, y si esa ya pasó responde 422 FECHA_DE_CIERRE_VENCIDA.
 */
export const cuerpoParaAbrirLaBusqueda = (fecha) => ({
  busquedaAbierta: true,
  busquedaHasta: fecha ? `${fecha}T23:59:59-03:00` : null,
});
