import { EstadoProyecto, Modalidad, UnidadCompromiso } from '../dominio.js';
import { ID } from './ids.js';

/**
 * Proyectos en todos los estados y con todas las situaciones de búsqueda (que es de cada perfil). Se guardan en forma de tabla:
 * los perfiles y logros van adentro, pero el colectivo, las habilidades y las colaboraciones se resuelven al
 * responder (ver ../serializadores.js), como hace el backend.
 *
 * Fechas fijas (no relativas a hoy) para que los fixtures no cambien entre corridas. La convocatoria con fecha
 * a futuro cierra en 2030; la vencida, en marzo de 2026.
 */

/** La búsqueda es de cada perfil: abierta o cerrada y, si está abierta, hasta cuándo (null = sin fecha). */
const busqueda = (busquedaAbierta, busquedaHasta = null) => ({ busquedaAbierta, busquedaHasta });

const perfil = (
  id,
  descripcion,
  compromiso,
  modalidades,
  requeridas,
  opcionales,
  cupo,
  { busquedaAbierta, busquedaHasta } = busqueda(true)
) => ({
  id,
  descripcion,
  compromiso,
  modalidades,
  cupo,
  busquedaAbierta,
  busquedaHasta,
  habilidadesRequeridasIds: requeridas,
  habilidadesOpcionalesIds: opcionales,
});

const horasSemanales = (cantidad) => ({ unidad: UnidadCompromiso.HORAS_SEMANALES, cantidad });
const horasMensuales = (cantidad) => ({ unidad: UnidadCompromiso.HORAS_MENSUALES, cantidad });
const horasTotales = (cantidad) => ({ unidad: UnidadCompromiso.HORAS_TOTALES, cantidad });

export const proyectos = [
  {
    id: ID.proyecto.turnos,
    titulo: 'Sistema de turnos para el comedor',
    descripcion:
      'Una web para que las familias reserven su vianda del día y el comedor sepa cuántas preparar. ' +
      'Hoy los turnos se anotan a mano en un cuaderno.',
    estado: EstadoProyecto.ACTIVO,
    colectivoId: ID.colectivo.comedor,
    enlaceSistema: null,
    enlaceCodigoFuente: 'https://github.com/comedor-alegre/turnos',
    perfiles: [
      perfil(
        ID.perfil.turnosFrontend,
        'Desarrollo de la interfaz de reserva con React',
        horasSemanales(5),
        [Modalidad.GRATUITA],
        [ID.habilidad.react],
        [ID.habilidad.accesibilidad, ID.habilidad.testing],
        2,
        busqueda(true)
      ),
      perfil(
        ID.perfil.turnosBackend,
        'API de turnos y de padrón de familias',
        horasSemanales(4),
        [Modalidad.GRATUITA, Modalidad.CON_INCENTIVO],
        [ID.habilidad.node, ID.habilidad.baseDeDatos],
        [ID.habilidad.devops],
        1,
        busqueda(true)
      ),
      perfil(
        ID.perfil.turnosDiseno,
        'Diseño de la experiencia de reserva',
        horasMensuales(12),
        [Modalidad.GRATUITA],
        [ID.habilidad.uxUi],
        [],
        null,
        busqueda(true)
      ),
    ],
    logros: [
      {
        id: ID.logro.turnosMaqueta,
        descripcion: 'Maqueta navegable validada con diez familias del barrio',
        porcentajeConcrecion: 20,
        fecha: '2026-08-12T15:00:00.000Z',
      },
      {
        id: ID.logro.turnosAltas,
        descripcion: 'Alta de familias y padrón en funcionamiento',
        porcentajeConcrecion: 45,
        fecha: '2026-10-03T15:00:00.000Z',
      },
    ],
  },
  {
    id: ID.proyecto.mapaHuertas,
    titulo: 'Mapa de huertas comunitarias',
    descripcion:
      'Un mapa abierto con las huertas de las sierras de Córdoba: qué cultivan, cuándo se puede visitar y ' +
      'cómo sumarse como voluntaria o voluntario.',
    estado: EstadoProyecto.ACTIVO,
    colectivoId: ID.colectivo.huerta,
    enlaceSistema: 'https://huertas-esperanza.example.org',
    enlaceCodigoFuente: 'https://github.com/huerta-esperanza/mapa',
    perfiles: [
      perfil(
        ID.perfil.mapaFrontend,
        'Mapa interactivo y listado de huertas',
        horasSemanales(6),
        [Modalidad.GRATUITA],
        [ID.habilidad.react],
        [ID.habilidad.accesibilidad],
        1,
        busqueda(true, '2030-06-30T23:59:59.000Z')
      ),
      perfil(
        ID.perfil.mapaDatos,
        'Relevamiento y limpieza de los datos de cada huerta',
        horasTotales(30),
        [Modalidad.GRATUITA, Modalidad.CONTRATACION_EVENTUAL],
        [ID.habilidad.datos],
        [ID.habilidad.baseDeDatos],
        3,
        busqueda(true, '2030-06-30T23:59:59.000Z')
      ),
    ],
    logros: [
      {
        id: ID.logro.mapaRelevamiento,
        descripcion: 'Relevamiento de 24 huertas en 6 localidades',
        porcentajeConcrecion: 60,
        fecha: '2026-09-20T15:00:00.000Z',
      },
    ],
  },
  {
    id: ID.proyecto.catalogoBibliotecas,
    titulo: 'Catálogo compartido de bibliotecas populares',
    descripcion:
      'Un catálogo único para consultar qué libros tiene cada biblioteca de la red y pedirlos en préstamo.',
    estado: EstadoProyecto.ACTIVO,
    colectivoId: ID.colectivo.bibliotecas,
    enlaceSistema: null,
    enlaceCodigoFuente: null,
    perfiles: [
      perfil(
        ID.perfil.bibliotecasBackend,
        'Importador de catálogos y API de consulta',
        horasSemanales(3),
        [Modalidad.GRATUITA],
        [ID.habilidad.node, ID.habilidad.baseDeDatos],
        [],
        2,
        busqueda(false)
      ),
    ],
    logros: [],
  },
  {
    id: ID.proyecto.donaciones,
    titulo: 'Registro de donaciones',
    descripcion:
      'Una planilla web para registrar qué donaciones llegan, quién las dona y a qué familia se entregan.',
    estado: EstadoProyecto.ACTIVO,
    colectivoId: ID.colectivo.manosDelSur,
    enlaceSistema: null,
    enlaceCodigoFuente: null,
    perfiles: [
      perfil(
        ID.perfil.donacionesFrontend,
        'Formularios y listados de donaciones',
        horasSemanales(4),
        [Modalidad.GRATUITA],
        [ID.habilidad.react],
        [],
        null,
        busqueda(true, '2026-03-31T23:59:59.000Z')
      ),
    ],
    logros: [],
  },
  {
    id: ID.proyecto.calidadDelAgua,
    titulo: 'Alertas de calidad del agua',
    descripcion:
      'Tablero y avisos por mensaje cuando los sensores de los pozos detectan agua no apta para consumo.',
    estado: EstadoProyecto.PAUSADO,
    colectivoId: ID.colectivo.aguaParaTodos,
    enlaceSistema: null,
    enlaceCodigoFuente: 'https://github.com/agua-para-todos/alertas',
    perfiles: [
      perfil(
        ID.perfil.aguaDatos,
        'Análisis de las lecturas de los sensores',
        horasMensuales(10),
        [Modalidad.GRATUITA],
        [ID.habilidad.datos],
        [],
        1,
        busqueda(false)
      ),
    ],
    logros: [
      {
        id: ID.logro.aguaSensores,
        descripcion: 'Primeros 8 sensores instalados y enviando datos',
        porcentajeConcrecion: 35,
        fecha: '2026-06-18T15:00:00.000Z',
      },
    ],
  },
  {
    id: ID.proyecto.reservasDelSalon,
    titulo: 'Reservas del salón vecinal',
    descripcion: 'Aplicación para reservar el salón de la asamblea para cumpleaños y reuniones.',
    estado: EstadoProyecto.CANCELADO,
    colectivoId: ID.colectivo.asambleaRosario,
    enlaceSistema: null,
    enlaceCodigoFuente: null,
    perfiles: [
      perfil(
        ID.perfil.reservasMobile,
        'Aplicación móvil de reservas',
        horasSemanales(5),
        [Modalidad.GRATUITA],
        [ID.habilidad.mobile],
        [],
        1,
        busqueda(false)
      ),
    ],
    logros: [],
  },
  {
    id: ID.proyecto.portalCooperativas,
    titulo: 'Portal de la cooperativa',
    descripcion:
      'Sitio institucional de la cooperativa con catálogo de productos y formulario de contacto.',
    estado: EstadoProyecto.FINALIZADO,
    colectivoId: ID.colectivo.tejiendoRedes,
    enlaceSistema: 'https://tejiendoredes.example.org',
    enlaceCodigoFuente: 'https://github.com/tejiendo-redes/portal',
    perfiles: [
      perfil(
        ID.perfil.portalFrontend,
        'Sitio web con React',
        horasSemanales(6),
        [Modalidad.GRATUITA],
        [ID.habilidad.react],
        [],
        2,
        busqueda(false)
      ),
      perfil(
        ID.perfil.portalDocumentacion,
        'Manual de carga de productos',
        horasTotales(15),
        [Modalidad.GRATUITA],
        [ID.habilidad.documentacion],
        [],
        1,
        busqueda(false)
      ),
    ],
    logros: [
      {
        id: ID.logro.portalPublicado,
        descripcion: 'Sitio publicado y primeros pedidos recibidos',
        porcentajeConcrecion: 100,
        fecha: '2026-07-30T15:00:00.000Z',
      },
    ],
  },
  {
    id: ID.proyecto.feriaVendimia,
    titulo: 'Tablero de la feria de la vendimia',
    descripcion:
      'Una pantalla para mostrar en la feria qué puestos hay, qué venden y cuáles están abiertos ahora.',
    estado: EstadoProyecto.ACTIVO,
    colectivoId: ID.colectivo.vendimia,
    enlaceSistema: null,
    enlaceCodigoFuente: null,
    perfiles: [
      perfil(
        ID.perfil.feriaFrontend,
        'Tablero de puestos para pantalla grande',
        horasSemanales(3),
        [Modalidad.CON_INCENTIVO],
        [ID.habilidad.react, ID.habilidad.uxUi],
        [],
        null,
        busqueda(true)
      ),
    ],
    logros: [],
  },
];
