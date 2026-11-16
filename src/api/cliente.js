import axios from 'axios';
import { FRASES, fraseDeError } from '../lib/errores.js';

/**
 * Cliente HTTP de la API (axios, pauta de la cátedra). Todas las pantallas piden por acá, nunca con fetch suelto.
 * Es la base de X-10 (cliente de API y manejo global de errores), que es de Bruno: él lo completa.
 *
 * - Base `/api`: en desarrollo Vite lo reenvía al backend (vite.config.js) y en producción Express sirve el front
 *   y la API desde el mismo origen. Así la cookie httpOnly con el JWT viaja sola y no hace falta guardar ni
 *   mandar el token a mano.
 * - Cada error sale como `ErrorDeApi`, con la frase lista para mostrar (lib/errores.js). Ninguna pantalla muestra
 *   el `message` del backend ni un número de estado.
 * - En los tests y en /catalogo responde MSW (src/mocks), con las mismas rutas.
 *
 * @example
 *   import { api } from '../api/cliente.js';
 *   const { data: proyecto } = await api.get(`/proyectos/${encodeURIComponent(id)}`);
 *   try { await api.post(`/proyectos/${encodeURIComponent(id)}/postulaciones`, { perfilId }); }
 *   catch (error) { mostrarAviso(error.frase); }   // error es un ErrorDeApi
 */

export class ErrorDeApi extends Error {
  /**
   * @param {object} datos
   * @param {number|null} datos.status   estado HTTP, o null si no hubo respuesta
   * @param {string|null} datos.codigo   `codigo` del backend (X-03), o null si no vino
   * @param {string} datos.frase         frase para la persona (lib/errores.js)
   * @param {boolean} datos.sinRespuesta  true si no llegó respuesta (red caída o corte)
   * @param {unknown} datos.cuerpo       cuerpo de la respuesta, para depurar; no se muestra
   */
  constructor({ status, codigo, frase, sinRespuesta, cuerpo }) {
    super(frase);
    this.name = 'ErrorDeApi';
    this.status = status;
    this.codigo = codigo;
    this.frase = frase;
    this.sinRespuesta = sinRespuesta;
    this.cuerpo = cuerpo;
  }
}

const METODOS_DE_LECTURA = ['get', 'head', 'options'];

/** Pasa un error de axios a ErrorDeApi. Exportado para los tests. */
export function aErrorDeApi(error) {
  if (error instanceof ErrorDeApi) return error;
  const respuesta = error?.response;
  if (!respuesta) {
    // Sin respuesta: si era una lectura, es la red; si estaba enviando datos, no sabemos si se guardó.
    const metodo = String(error?.config?.method ?? 'get').toLowerCase();
    const frase = METODOS_DE_LECTURA.includes(metodo) ? FRASES.RED : FRASES.CORTE_AL_ENVIAR;
    return new ErrorDeApi({ status: null, codigo: null, frase, sinRespuesta: true, cuerpo: null });
  }
  const cuerpo = respuesta.data ?? null;
  const codigo = typeof cuerpo?.codigo === 'string' ? cuerpo.codigo : null;
  return new ErrorDeApi({
    status: respuesta.status,
    codigo,
    frase: fraseDeError({ codigo, status: respuesta.status }),
    sinRespuesta: false,
    cuerpo,
  });
}

export const api = axios.create({
  baseURL: '/api',
  headers: { Accept: 'application/json' },
});

api.interceptors.response.use(
  (respuesta) => respuesta,
  (error) => Promise.reject(aErrorDeApi(error))
);
