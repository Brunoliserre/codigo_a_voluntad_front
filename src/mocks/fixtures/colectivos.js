import { TipoColectivo } from '../dominio.js';
import { ID } from './ids.js';
import { ubicacionDeLocalidad } from './ubicaciones.js';

/**
 * Colectivos con provincias reales. Uno es de alcance nacional (`ubicacion: null`, como el backend).
 * `ubicacion` tiene la forma del DTO: provincia, municipio (o null) y localidad.
 */
export const colectivos = [
  {
    id: ID.colectivo.comedor,
    nombre: 'Comedor Alegre',
    descripcion: 'Comedor infantil y merendero del barrio de Liniers. Damos 180 viandas por día.',
    tipoColectivo: TipoColectivo.ASOCIACION_BARRIAL,
    ubicacion: ubicacionDeLocalidad('02', '0200101001'),
  },
  {
    id: ID.colectivo.manosDelSur,
    nombre: 'Fundación Manos del Sur',
    descripcion: 'Acompañamos a familias de la Patagonia con ropa, alimentos y oficios.',
    tipoColectivo: TipoColectivo.FUNDACION,
    ubicacion: ubicacionDeLocalidad('58', '5802101001'),
  },
  {
    id: ID.colectivo.asambleaRosario,
    nombre: 'Asamblea Vecinal del Parque',
    descripcion:
      'Vecinas y vecinos de Rosario que cuidamos el parque y organizamos la feria barrial.',
    tipoColectivo: TipoColectivo.ASAMBLEA,
    ubicacion: ubicacionDeLocalidad('82', '8202101001'),
  },
  {
    id: ID.colectivo.huerta,
    nombre: 'Huerta Comunitaria La Esperanza',
    descripcion: 'Huertas agroecológicas en escuelas y barrios de las sierras cordobesas.',
    tipoColectivo: TipoColectivo.ASOCIACION_BARRIAL,
    ubicacion: ubicacionDeLocalidad('14', '1402101001'),
  },
  {
    id: ID.colectivo.aguaParaTodos,
    nombre: 'Agua Para Todos',
    descripcion: 'Organización que lleva agua segura a parajes rurales del norte argentino.',
    tipoColectivo: TipoColectivo.ONG,
    ubicacion: ubicacionDeLocalidad('90', '9001401001'),
  },
  {
    id: ID.colectivo.tejiendoRedes,
    nombre: 'Cooperativa Tejiendo Redes',
    descripcion: 'Cooperativa de trabajo de productoras textiles de la provincia de Misiones.',
    tipoColectivo: TipoColectivo.ONG,
    ubicacion: ubicacionDeLocalidad('54', '5402801001'),
  },
  {
    id: ID.colectivo.bibliotecas,
    nombre: 'Red Federal de Bibliotecas Populares',
    descripcion: 'Red que reúne a bibliotecas populares de todo el país para compartir recursos.',
    tipoColectivo: TipoColectivo.FUNDACION,
    ubicacion: null,
  },
  {
    id: ID.colectivo.vendimia,
    nombre: 'Vendimia Solidaria',
    descripcion: 'Feria anual de emprendimientos de la economía popular en el Gran Mendoza.',
    tipoColectivo: TipoColectivo.ASAMBLEA,
    ubicacion: ubicacionDeLocalidad('50', '5001401001'),
  },
];
