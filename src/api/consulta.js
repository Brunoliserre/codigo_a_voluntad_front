import { CodigoDeError, FRASES_POR_CODIGO } from '../lib/errores.js';
import useSesion from '../sesion/useSesion.js';
import { ErrorDeApi } from './cliente.js';

/**
 * Arma la query de un listado tal como la espera el backend (origin/main 39b0251). Lo usan los hooks de src/api;
 * las pantallas no lo necesitan.
 *
 * Los schemas de la query del backend son estrictos (`z.strictObject`): una clave de más, un texto vacío o una
 * lista vacía responden 400. Por eso:
 * - se descartan `undefined`, `null`, los textos vacíos (después de recortar) y las listas vacías;
 * - una lista va como array JSON en texto: `habilidades: ['a', 'b']` → `?habilidades=["a","b"]`
 *   (`codigosEnQuery` de src/schemas/comunes.schema.js). Axios por defecto mandaría `habilidades[]=a&…`;
 * - un booleano va como 'true' o 'false' (`?aceptaPostulaciones=`, `?leido=`);
 * - solo pasan las claves de `permitidas`, en ese orden (así la clave de consulta es estable).
 *
 *   armarConsulta({ q: ' turnos ', habilidades: [], leido: false }, ['q', 'habilidades', 'leido'])
 *   // { q: 'turnos', leido: 'false' }
 *
 * @param {Record<string, unknown>} valores
 * @param {readonly string[]} permitidas
 * @returns {Record<string, string | number>}
 */
export function armarConsulta(valores = {}, permitidas) {
  const consulta = {};
  for (const clave of permitidas) {
    let valor = valores[clave];
    if (valor === undefined || valor === null) continue;
    if (typeof valor === 'string') {
      valor = valor.trim();
      if (valor === '') continue;
    } else if (Array.isArray(valor)) {
      if (valor.length === 0) continue;
      valor = JSON.stringify(valor);
    } else if (typeof valor === 'boolean') {
      valor = String(valor);
    }
    consulta[clave] = valor;
  }
  return consulta;
}

/**
 * Pide TODAS las páginas de un listado paginado y devuelve los resultados juntos, en el orden de la API. Para las
 * pantallas que necesitan la lista entera para contar y agrupar (Postulaciones recibidas, Equipo, Mis colaboraciones):
 * los contadores salen del mismo dato que se dibuja (U6). Pide de a 50, el máximo del backend.
 *
 * @param {import('axios').AxiosInstance} cliente
 * @param {string} ruta
 * @param {{ orden?: string, signal?: AbortSignal }} [opciones]
 */
export async function pedirTodasLasPaginas(cliente, ruta, { orden = 'antiguos', signal } = {}) {
  const resultados = [];
  for (let pagina = 1; ; pagina += 1) {
    const { data } = await cliente.get(ruta, { params: { pagina, limite: 50, orden }, signal });
    resultados.push(...data.resultados);
    if (pagina >= (data.totalPaginas ?? 1)) return resultados;
  }
}

/** Las de paginación y orden, comunes a todos los listados paginados (`paginacionQuery` y `ordenQuery`). */
export const PAGINACION_Y_ORDEN = Object.freeze(['pagina', 'limite', 'orden']);

/**
 * Un hook de la persona sin sesión (no hay `colaboradoraId`). Las consultas quedan deshabilitadas y no llegan acá;
 * una mutación sí, y rechaza con lo mismo que respondería el backend (401 NO_AUTENTICADO) sin hacer el pedido.
 * Qué hacer con un 401 (llevar a /sesion-vencida) es del manejo global de X-09/X-10, no de estos hooks.
 */
export const errorSinSesion = () =>
  new ErrorDeApi({
    status: 401,
    codigo: CodigoDeError.NO_AUTENTICADO,
    frase: FRASES_POR_CODIGO[CodigoDeError.NO_AUTENTICADO],
    sinRespuesta: false,
    cuerpo: null,
  });

/**
 * El id de la persona colaboradora con sesión (`usuario.colaboradoraId` de src/sesion/useSesion.js), o null sin
 * sesión o con otro rol. Los hooks de la persona lo usan para la URL y para `enabled`.
 */
export const useColaboradoraId = () => useSesion().usuario?.colaboradoraId ?? null;
