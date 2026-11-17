import { db } from '../estado.js';
import { cifrasDTO, habilidadDTO, localidadDTO, provinciaDTO } from '../serializadores.js';
import { exigirRol } from '../sesion.js';
import { Rol } from '../dominio.js';
import * as esquemas from '../esquemas.js';
import { fallar, get, idDe, json, leerJson, post, validar, buscarPorId } from '../respuestas.js';

/** GET /api/healthcheck, cifras, habilidades, provincias y localidades: datos de referencia, todos públicos salvo el alta. */

// Como `crearHabilidad` del backend: solo minúsculas y los espacios a guion bajo, sin quitar tildes ni símbolos
// («Diseño (UX)» da `diseño_(ux)`). El título ya viene recortado por el esquema
const codigoDeHabilidad = (titulo) => titulo.toLowerCase().replace(/\s+/g, '_');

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
    const codigo = codigoDeHabilidad(datos.titulo);
    if (db.habilidades.some((h) => h.codigo === codigo)) {
      fallar('HABILIDAD_DUPLICADA', `Ya existe una habilidad con el código ${codigo}`);
    }
    const habilidad = { id: globalThis.crypto.randomUUID(), codigo, ...datos };
    db.habilidades.push(habilidad);
    return json(habilidadDTO(habilidad), 201);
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
