// Datos de muestra de Mis postulaciones para la vista de /catalogo y para los tests de la lista (la forma es la de
// colaboracion.dto.js del backend, origin/main 39b0251: lo mismo que devuelve GET /colaboradoras/:id/postulaciones).
// Son literales propios de esta pantalla: no leen el estado de los mocks (src/mocks), así una variante del catálogo no
// depende del orden en que se abre ni de la red.
import {
  EstadoColaboracion as E,
  EstadoProyecto,
  Modalidad,
  OrigenBaja,
  UnidadCompromiso,
} from '../../lib/enums.js';

const compromiso = (cantidad, unidad = UnidadCompromiso.HORAS_SEMANALES) => ({ cantidad, unidad });

const postulacion = (id, datos) => ({
  id,
  estado: E.PENDIENTE,
  fechaPostulacion: '2026-11-03T12:00:00.000Z',
  fechaInicio: null,
  fechaFin: null,
  motivoBaja: null,
  bajaPor: null,
  anonima: false,
  colaboradora: null,
  ...datos,
  proyecto: { id: `proyecto-${id}`, estado: EstadoProyecto.ACTIVO, ...datos.proyecto },
  perfil: {
    id: `perfil-${id}`,
    modalidades: [Modalidad.GRATUITA],
    compromiso: compromiso(5),
    ...datos.perfil,
  },
});

/** Una de cada situación: pendiente, pendiente anónima, aceptada anónima, rechazada, cerrada con el proyecto y baja. */
export const postulaciones = [
  postulacion('p1', {
    proyecto: { titulo: 'Registro de raciones y donaciones' },
    perfil: { descripcion: 'Formularios y listados con React' },
  }),
  postulacion('p2', {
    anonima: true,
    fechaPostulacion: '2026-11-06T12:00:00.000Z',
    proyecto: { titulo: 'Tienda en línea de la cooperativa' },
    perfil: { descripcion: 'Sitio web con React', compromiso: compromiso(8) },
  }),
  postulacion('p3', {
    estado: E.ACEPTADA,
    anonima: true,
    fechaPostulacion: '2026-10-20T12:00:00.000Z',
    fechaInicio: '2026-10-28T12:00:00.000Z',
    proyecto: { titulo: 'Catálogo y préstamos en línea' },
    perfil: { descripcion: 'Importador de catálogos y API de consulta' },
  }),
  postulacion('p4', {
    estado: E.RECHAZADA,
    fechaPostulacion: '2026-10-10T12:00:00.000Z',
    proyecto: { titulo: 'Grilla y archivo de programas' },
    perfil: {
      descripcion: 'Análisis de datos',
      compromiso: compromiso(20, UnidadCompromiso.HORAS_TOTALES),
    },
  }),
  postulacion('p5', {
    estado: E.CANCELADA,
    bajaPor: OrigenBaja.CIERRE_DEL_PROYECTO,
    fechaPostulacion: '2026-07-10T12:00:00.000Z',
    fechaFin: '2026-07-30T15:00:00.000Z',
    proyecto: { titulo: 'Portal de la cooperativa', estado: EstadoProyecto.FINALIZADO },
    perfil: { descripcion: 'Sitio web con React' },
  }),
  postulacion('p6', {
    estado: E.FINALIZADA,
    bajaPor: OrigenBaja.COLECTIVO,
    motivoBaja: 'El perfil dejó de ser necesario',
    fechaPostulacion: '2026-08-20T12:00:00.000Z',
    fechaInicio: '2026-08-27T12:00:00.000Z',
    fechaFin: '2026-10-15T12:00:00.000Z',
    proyecto: { titulo: 'Mapa de huertas comunitarias', estado: EstadoProyecto.PAUSADO },
    perfil: {
      descripcion: 'Relevamiento y limpieza de datos',
      compromiso: compromiso(3, UnidadCompromiso.HORAS_MENSUALES),
    },
  }),
];

/** El sobre paginado de la API: `sobreDe(lista, { pagina: 2, limite: 10, total: 12 })`. */
export function sobreDe(resultados, { pagina = 1, limite = 10, total = resultados.length } = {}) {
  return {
    resultados,
    pagina,
    limite,
    total,
    totalPaginas: Math.ceil(total / limite),
  };
}
