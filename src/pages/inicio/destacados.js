import { ORDENES } from '../../lib/enums.js';

/**
 * Qué es un proyecto «destacado» en la portada (N-201). No hay un dato de «destacado» en la API y no se inventa
 * uno: son los proyectos ACTIVOS que hoy reciben postulaciones (`aceptaPostulaciones: true`: convocatoria abierta y
 * en fecha, ver GET /proyectos), los más recientes primero (`orden: recientes`, el que aplica la API por defecto) y
 * un tramo corto: 3, una fila en escritorio. Cualquier otro criterio (por avance, por cupo) saldría de datos que la
 * lista no trae.
 *
 * Es lo único que pide la portada a useProyectos. La vista de estados de /catalogo arma su caché con el mismo
 * objeto, así las dos piden y guardan lo mismo.
 */
export const LIMITE_DE_DESTACADOS = 3;

export const FILTROS_DE_DESTACADOS = Object.freeze({
  aceptaPostulaciones: true,
  orden: ORDENES.RECIENTES,
  limite: LIMITE_DE_DESTACADOS,
});
