import { Rol } from '../dominio.js';
import { db, nuevoId } from '../estado.js';
import * as esquemas from '../esquemas.js';
import { ubicacionDeLocalidad } from '../fixtures/ubicaciones.js';
import {
  buscarPorId,
  fallar,
  get,
  idDe,
  json,
  leerConsulta,
  leerJson,
  normalizar,
  paginar,
  patch,
  post,
  validar,
} from '../respuestas.js';
import { colectivoDTO, proyectoDTO } from '../serializadores.js';
import { exigirColectivo, exigirRol } from '../sesion.js';
import { filtrarProyectos } from './proyectos.js';

/** Colectivos: listado público, alta administrativa, edición por el propio colectivo y sus proyectos. */

/** Ubicación (forma del DTO) de una localidad de los fixtures, o null si no existe. */
export function ubicacionPorLocalidadId(localidadId) {
  for (const provincia of db.provincias) {
    const localidad = db.localidadesPorProvincia[provincia.id]?.find((l) => l.id === localidadId);
    if (localidad) return ubicacionDeLocalidad(provincia.id, localidad.id);
  }
  return null;
}

/**
 * Crea el colectivo en las tablas. Con `estricto` (registro), una localidad inexistente es un 422
 * (REFERENCIA_INEXISTENTE); en el alta administrativa y la edición es un 400.
 */
export function crearColectivoEnLaBase(datos, { estricto = false } = {}) {
  let ubicacion = null;
  if (datos.localidadId !== undefined) {
    ubicacion = ubicacionPorLocalidadId(datos.localidadId);
    if (!ubicacion) fallarPorLocalidad(estricto);
  }
  const colectivo = {
    id: nuevoId(),
    nombre: datos.nombre,
    descripcion: datos.descripcion,
    tipoColectivo: datos.tipoColectivo,
    ubicacion,
  };
  db.colectivos.push(colectivo);
  return colectivo;
}

function fallarPorLocalidad(estricto) {
  if (estricto) fallar('REFERENCIA_INEXISTENTE', 'La localidad indicada no existe');
  fallar('DATOS_INVALIDOS', "Error en el campo 'localidadId': La localidad no existe", {
    errores: [{ campo: 'localidadId', mensaje: 'La localidad no existe' }],
  });
}

const ordenadosPorId = (lista) => [...lista].sort((a, b) => a.id.localeCompare(b.id));

export const handlersDeColectivos = [
  // X-02: hoy devuelve la colección completa; con el contrato final es un listado paginado
  get('/colectivos', ({ request }) => {
    const consulta = leerConsulta(request, esquemas.consultaColectivos);
    const buscado = consulta.q ? normalizar(consulta.q) : null;
    const coinciden = db.colectivos.filter(
      (c) => !buscado || normalizar(c.nombre).includes(buscado)
    );
    return json(paginar(ordenadosPorId(coinciden).map(colectivoDTO), consulta));
  }),

  post('/colectivos', async ({ request }) => {
    exigirRol(Rol.ADMIN);
    const datos = validar(esquemas.crearColectivo, await leerJson(request));
    return json(colectivoDTO(crearColectivoEnLaBase(datos)), 201);
  }),

  get('/colectivos/:id', ({ params }) => {
    return json(colectivoDTO(buscarPorId(db.colectivos, idDe(params.id), 'el colectivo')));
  }),

  patch('/colectivos/:id', async ({ request, params }) => {
    exigirColectivo(params.id);
    const colectivo = buscarPorId(db.colectivos, idDe(params.id), 'el colectivo');
    const datos = validar(esquemas.actualizarColectivo, await leerJson(request));
    const { localidadId, ...resto } = datos;
    if (localidadId === null) {
      colectivo.ubicacion = null; // sin ubicación: el colectivo pasa a ser de alcance nacional
    } else if (localidadId !== undefined) {
      const ubicacion = ubicacionPorLocalidadId(localidadId);
      if (!ubicacion) fallarPorLocalidad(false);
      colectivo.ubicacion = ubicacion;
    }
    Object.assign(colectivo, resto);
    return json(colectivoDTO(colectivo));
  }),

  // Pública, con los mismos filtros y paginación que GET /proyectos («Mis proyectos» y la página del colectivo)
  get('/colectivos/:id/proyectos', ({ request, params }) => {
    const colectivo = buscarPorId(db.colectivos, idDe(params.id), 'el colectivo');
    const consulta = leerConsulta(request, esquemas.consultaProyectos);
    const delColectivo = db.proyectos.filter((p) => p.colectivoId === colectivo.id);
    return json(paginar(filtrarProyectos(delColectivo, consulta).map(proyectoDTO), consulta));
  }),
];
