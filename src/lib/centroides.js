/**
 * Centroides de las 24 jurisdicciones argentinas para el mapa de Explorar (N-403, D24: «centroides en el front»).
 * La API no manda coordenadas: cada marcador se ubica en el centro aproximado de su provincia.
 *
 * - La clave es el id de provincia de Geo/INDEC, el mismo que devuelve GET /provincias y que va en ?provincia= de
 *   GET /proyectos ('14' es Córdoba). Es texto de dos cifras, con el cero adelante ('02', '06').
 * - Los valores son `[latitud, longitud]` en grados decimales, aproximados (los centroides que publica el servicio
 *   Georef, redondeados a dos decimales). Alcanzan para un marcador por provincia; no sirven para ubicar un colectivo.
 * - Tierra del Fuego, Antártida e Islas del Atlántico Sur (94) se ubica en la Isla Grande, que es donde está la
 *   capital: el centroide del territorio entero caería en el mar.
 * - Una provincia que no está acá no tiene marcador, pero sigue en la lista equivalente del mapa.
 */
export const CENTROIDES = Object.freeze({
  '02': [-34.61, -58.44], // Ciudad Autónoma de Buenos Aires
  '06': [-36.68, -60.56], // Buenos Aires
  10: [-27.34, -66.95], // Catamarca
  14: [-32.14, -63.8], // Córdoba
  18: [-28.77, -57.8], // Corrientes
  22: [-26.39, -60.77], // Chaco
  26: [-43.79, -68.53], // Chubut
  30: [-32.06, -59.2], // Entre Ríos
  34: [-24.9, -59.93], // Formosa
  38: [-23.32, -65.76], // Jujuy
  42: [-37.13, -65.45], // La Pampa
  46: [-29.69, -67.18], // La Rioja
  50: [-34.63, -68.58], // Mendoza
  54: [-26.88, -54.65], // Misiones
  58: [-38.64, -70.12], // Neuquén
  62: [-40.41, -67.23], // Río Negro
  66: [-24.3, -64.81], // Salta
  70: [-30.87, -68.89], // San Juan
  74: [-33.76, -66.03], // San Luis
  78: [-48.82, -69.96], // Santa Cruz
  82: [-30.71, -60.95], // Santa Fe
  86: [-27.78, -63.25], // Santiago del Estero
  90: [-26.95, -65.36], // Tucumán
  94: [-54.32, -67.63], // Tierra del Fuego, Antártida e Islas del Atlántico Sur (Isla Grande)
});

/** Límites del territorio continental e insular, para encuadrar el mapa: `[[sur, oeste], [norte, este]]`. */
export const LIMITES_DE_ARGENTINA = Object.freeze([
  [-55.1, -73.6],
  [-21.8, -53.6],
]);

/** El centroide de una provincia por su id de Geo, o `null` si no hay. */
export const centroideDe = (provinciaId) =>
  Object.hasOwn(CENTROIDES, String(provinciaId)) ? CENTROIDES[String(provinciaId)] : null;
