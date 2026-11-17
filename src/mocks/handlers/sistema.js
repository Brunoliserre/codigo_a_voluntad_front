import { db } from '../estado.js';
import { cifrasDTO, habilidadDTO, localidadDTO, provinciaDTO } from '../serializadores.js';
import { exigirRol } from '../sesion.js';
import { Rol } from '../dominio.js';
import * as esquemas from '../esquemas.js';
import {
  fallar,
  get,
  idDe,
  json,
  leerJson,
  patch,
  post,
  validar,
  buscarPorId,
} from '../respuestas.js';

/**
 * GET /api/healthcheck, cifras, habilidades, provincias y localidades: datos de referencia, todos públicos salvo el
 * alta y el cambio de nombre de una habilidad (solo ADMIN).
 */

// Como `normalizarTitulo` del backend (src/domain/habilidad/habilidad.js): solo minúsculas y los espacios a guion
// bajo, sin quitar tildes ni símbolos («Diseño (UX)» da `diseño_(ux)`). Es el código del alta y el título normalizado
// que guarda el índice unique. El título ya viene recortado por el esquema
const normalizarTitulo = (titulo) => titulo.toLowerCase().replace(/\s+/g, '_');

// Como `validarTituloLibre` del backend (src/services/habilidad.service.js): choca si, normalizado, otra habilidad
// ya lo tiene como código o como título normalizado. Después de un cambio de nombre título y código dejan de
// coincidir, por eso no alcanza con comparar códigos. La propia (`idPropio`) no choca consigo misma
function exigirTituloLibre(titulo, idPropio) {
  const normalizado = normalizarTitulo(titulo);
  const choca = db.habilidades.some(
    (h) =>
      h.id !== idPropio && (h.codigo === normalizado || normalizarTitulo(h.titulo) === normalizado)
  );
  if (choca) {
    fallar(
      'HABILIDAD_DUPLICADA',
      `Ya existe una habilidad con ese título o código (${normalizado})`
    );
  }
  return normalizado;
}

export const handlersDeSistema = [
  get('/healthcheck', () => json({ status: 'ok', timestamp: new Date().toISOString() })),

  // Pública y sin parámetros (X-12, origin/dev del backend): solo conteos para la portada
  get('/cifras', () => json(cifrasDTO())),

  // Un array sin paginar, como en origin/main (39b0251): X-02 no paginó este listado
  get('/habilidades', () => json(db.habilidades.map(habilidadDTO))),

  get('/habilidades/:id', ({ params }) => {
    const habilidad = buscarPorId(db.habilidades, idDe(params.id), 'la habilidad');
    return json(habilidadDTO(habilidad));
  }),

  post('/habilidades', async ({ request }) => {
    exigirRol(Rol.ADMIN);
    const datos = validar(esquemas.crearHabilidad, await leerJson(request));
    const codigo = exigirTituloLibre(datos.titulo);
    const habilidad = { id: globalThis.crypto.randomUUID(), codigo, ...datos };
    db.habilidades.push(habilidad);
    return json(habilidadDTO(habilidad), 201);
  }),

  // Como `actualizar` del controller del backend: primero el rol (401/403), después el id (400), el cuerpo (400,
  // estricto), que exista (404) y que el título esté libre (409). Solo cambia el título: el código es el de alta
  patch('/habilidades/:id', async ({ request, params }) => {
    exigirRol(Rol.ADMIN);
    const id = idDe(params.id);
    const { titulo } = validar(esquemas.actualizarHabilidad, await leerJson(request));
    const habilidad = buscarPorId(db.habilidades, id, 'la habilidad');
    exigirTituloLibre(titulo, id);
    habilidad.titulo = titulo;
    return json(habilidadDTO(habilidad));
  }),

  // Públicas: el formulario de registro las necesita antes de que haya sesión. Son un listado completo (no
  // paginado) porque salen del servicio Geo, no de la base de datos del proyecto
  get('/provincias', () => json(db.provincias.map(provinciaDTO))),

  // Un id mal formado pasa por el esquema, como en el backend: 400 con `errores[]`
  get('/provincias/:id/localidades', ({ params }) => {
    const { id } = validar(esquemas.paramsDeProvincia, params);
    if (!db.provincias.some((p) => p.id === id)) {
      fallar('NO_ENCONTRADO', `No existe la provincia ${id}`);
    }
    return json((db.localidadesPorProvincia[id] ?? []).map(localidadDTO));
  }),
];
