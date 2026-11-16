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
  ordenar,
  paginar,
  patch,
  post,
  validar,
} from '../respuestas.js';
import { colectivoDTO, proyectoDTO } from '../serializadores.js';
import { exigirColectivo, exigirRol } from '../sesion.js';
import { conPendientesParaElDueno, filtrarProyectos, ordenarProyectos } from './proyectos.js';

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
 * Crea el colectivo en las tablas. Una localidad inexistente es un 400 DATOS_INVALIDOS sin `errores[]`, igual que
 * en el backend (`resolverUbicacion`) y en el alta, la edición y el registro.
 */
export function crearColectivoEnLaBase(datos) {
  let ubicacion = null;
  if (datos.localidadId !== undefined) {
    ubicacion = ubicacionPorLocalidadId(datos.localidadId);
    if (!ubicacion) fallarPorLocalidad(datos.localidadId);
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

// En el backend sale de un AppError, que no trae `errores[]`
function fallarPorLocalidad(localidadId) {
  fallar('DATOS_INVALIDOS', `No existe la localidad ${localidadId}`);
}

export const handlersDeColectivos = [
  // Paginado como en origin/main (39b0251, X-02), con `?q=`, `?pagina=`, `?limite=` y `?orden=` (por defecto el
  // último dado de alta primero)
  get('/colectivos', ({ request }) => {
    const consulta = leerConsulta(request, esquemas.consultaColectivos);
    const buscado = consulta.q ? normalizar(consulta.q) : null;
    const coinciden = db.colectivos.filter(
      (c) => !buscado || normalizar(c.nombre).includes(buscado)
    );
    return json(paginar(ordenar(coinciden, consulta.orden).map(colectivoDTO), consulta));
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
      if (!ubicacion) fallarPorLocalidad(localidadId);
      colectivo.ubicacion = ubicacion;
    }
    Object.assign(colectivo, resto);
    return json(colectivoDTO(colectivo));
  }),

  // Pública, con los mismos filtros (también `?provincia=`), orden y paginación que GET /proyectos («Mis proyectos»
  // y la página del colectivo). Como el backend: el id y la query se validan (400) antes de buscar el colectivo (404)
  get('/colectivos/:id/proyectos', ({ request, params }) => {
    const id = idDe(params.id);
    const consulta = leerConsulta(request, esquemas.consultaProyectos);
    const colectivo = buscarPorId(db.colectivos, id, 'el colectivo');
    const delColectivo = db.proyectos.filter((p) => p.colectivoId === colectivo.id);
    const proyectos = ordenarProyectos(filtrarProyectos(delColectivo, consulta), consulta.orden);
    return json(
      paginar(
        proyectos.map((proyecto) => conPendientesParaElDueno(proyectoDTO(proyecto), proyecto)),
        consulta
      )
    );
  }),
];
