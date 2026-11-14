import { db } from '../estado.js';
import { habilidadDTO, localidadDTO, provinciaDTO } from '../serializadores.js';
import { exigirRol } from '../sesion.js';
import { Rol } from '../dominio.js';
import * as esquemas from '../esquemas.js';
import {
  fallar,
  get,
  idDe,
  json,
  leerConsulta,
  leerJson,
  normalizar,
  paginar,
  post,
  validar,
  buscarPorId,
} from '../respuestas.js';

/** GET /api/healthcheck, habilidades, provincias y localidades: datos de referencia, todos públicos salvo el alta. */

const codigoDeHabilidad = (titulo) =>
  normalizar(titulo)
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');

export const handlersDeSistema = [
  get('/healthcheck', () => json({ status: 'ok', timestamp: new Date().toISOString() })),

  // X-02: hoy devuelve la colección completa; con el contrato final es un listado paginado
  get('/habilidades', ({ request }) => {
    const consulta = leerConsulta(request, esquemas.consultaHabilidades);
    return json(paginar(db.habilidades.map(habilidadDTO), consulta));
  }),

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

  get('/provincias/:id/localidades', ({ params }) => {
    if (!/^\d{2}$/.test(params.id)) {
      fallar(
        'DATOS_INVALIDOS',
        "Error en el campo 'id': Debe ser un código de provincia de 2 dígitos"
      );
    }
    if (!db.provincias.some((p) => p.id === params.id)) {
      fallar('NO_ENCONTRADO', `No existe la provincia con el código ${params.id}`);
    }
    return json((db.localidadesPorProvincia[params.id] ?? []).map(localidadDTO));
  }),
];
