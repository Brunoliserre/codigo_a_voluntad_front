import { claves } from '../../api/claves.js';
import { ponerCargando, ponerDatos, ponerError } from '../../catalogo/estadosDeConsulta.js';
import { db } from '../../mocks/estado.js';
import { filtrarProyectos } from '../../mocks/handlers/proyectos.js';
import { paginar } from '../../mocks/respuestas.js';
import { provinciaDTO, proyectoDTO } from '../../mocks/serializadores.js';
import { consultaDeCantidad } from './cantidadesPorProvincia.js';

/*
 * Solo para las vistas de estados de /catalogo (MapaProyectos y Explorar en la vista Mapa): precarga SIN RED lo que
 * pide MapaProyectos, con la misma clave que arma useCantidadesPorProvincia.
 */

/**
 * Precarga las provincias y la cantidad de cada una con esos filtros. Opciones: `vacio` (todas en 0), `cargando` o
 * `error` (un errorDeMuestra) en las cantidades.
 */
export function precargarCantidades(client, filtros = {}, { vacio, cargando, error } = {}) {
  ponerDatos(client, claves.catalogos.provincias(), db.provincias.map(provinciaDTO));
  for (const provincia of db.provincias) {
    const clave = claves.proyectos.listado(consultaDeCantidad(filtros, provincia.id));
    if (cargando) ponerCargando(client, clave);
    else if (error) ponerError(client, clave, error);
    else {
      const proyectos = vacio
        ? []
        : filtrarProyectos(db.proyectos, {
            q: filtros.q?.trim() || undefined,
            habilidades: filtros.habilidades?.length ? filtros.habilidades : undefined,
            estado: filtros.estado,
            aceptaPostulaciones: filtros.aceptaPostulaciones,
            provincia: provincia.id,
          }).map(proyectoDTO);
      ponerDatos(client, clave, paginar(proyectos, { pagina: 1, limite: 1 }));
    }
  }
}
