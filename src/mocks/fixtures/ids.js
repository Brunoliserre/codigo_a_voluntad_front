/**
 * Ids estables de los fixtures. El backend usa UUID, así que acá también: un UUID v4 válido por entidad,
 * armado con un prefijo por tipo y un número (el mismo id en todas las corridas y en todas las vistas).
 * Los tests y las vistas de /catalogo se refieren a las entidades por nombre: `ID.proyecto.turnos`.
 */

const PREFIJOS = {
  colectivo: '00000001',
  proyecto: '00000002',
  perfil: '00000003',
  logro: '00000004',
  colaboradora: '00000005',
  colaboracion: '00000006',
  habilidad: '00000007',
  mensaje: '00000008',
  usuario: '00000009',
  inexistente: 'ffffffff',
};

/** UUID v4 válido y estable: `crearId('proyecto', 3)`. */
export const crearId = (tipo, numero) =>
  `${PREFIJOS[tipo]}-0000-4000-8000-${String(numero).padStart(12, '0')}`;

export const ID = Object.freeze({
  colectivo: {
    comedor: crearId('colectivo', 1),
    manosDelSur: crearId('colectivo', 2),
    asambleaRosario: crearId('colectivo', 3),
    huerta: crearId('colectivo', 4),
    aguaParaTodos: crearId('colectivo', 5),
    tejiendoRedes: crearId('colectivo', 6),
    bibliotecas: crearId('colectivo', 7),
    vendimia: crearId('colectivo', 8),
  },
  proyecto: {
    turnos: crearId('proyecto', 1), // ACTIVO, convocatoria abierta, perfiles con cupo libre y lleno
    mapaHuertas: crearId('proyecto', 2), // ACTIVO, convocatoria abierta con fecha de cierre
    catalogoBibliotecas: crearId('proyecto', 3), // ACTIVO, convocatoria cerrada
    donaciones: crearId('proyecto', 4), // ACTIVO, convocatoria vencida
    calidadDelAgua: crearId('proyecto', 5), // PAUSADO
    reservasDelSalon: crearId('proyecto', 6), // CANCELADO
    portalCooperativas: crearId('proyecto', 7), // FINALIZADO
    feriaVendimia: crearId('proyecto', 8), // ACTIVO, sin colaboraciones todavía
  },
  perfil: {
    turnosFrontend: crearId('perfil', 1), // cupo 2, 1 aceptada: libre
    turnosBackend: crearId('perfil', 2), // cupo 1, 1 aceptada (anónima): lleno
    turnosDiseno: crearId('perfil', 3), // sin cupo
    mapaFrontend: crearId('perfil', 4), // cupo 1, 1 aceptada: lleno
    mapaDatos: crearId('perfil', 5), // cupo 3: libre
    bibliotecasBackend: crearId('perfil', 6),
    donacionesFrontend: crearId('perfil', 7),
    aguaDatos: crearId('perfil', 8),
    reservasMobile: crearId('perfil', 9),
    portalFrontend: crearId('perfil', 10),
    portalDocumentacion: crearId('perfil', 11),
    feriaFrontend: crearId('perfil', 12), // sin cupo
  },
  logro: {
    turnosMaqueta: crearId('logro', 1),
    turnosAltas: crearId('logro', 2),
    mapaRelevamiento: crearId('logro', 3),
    portalPublicado: crearId('logro', 4),
    aguaSensores: crearId('logro', 5),
  },
  colaboradora: {
    ana: crearId('colaboradora', 1), // nickname, acepta mensajes y notificaciones externas
    lucia: crearId('colaboradora', 2), // nombre y apellido, acepta mensajes internos
    tomas: crearId('colaboradora', 3), // no acepta mensajes
    valentina: crearId('colaboradora', 4), // pronombre elle
    marti: crearId('colaboradora', 5),
    camila: crearId('colaboradora', 6),
    sinContacto: crearId('colaboradora', 7), // sin medios de contacto
  },
  colaboracion: {
    anaTurnosFrontend: crearId('colaboracion', 1), // ACEPTADA
    luciaTurnosBackend: crearId('colaboracion', 2), // ACEPTADA y anónima
    valentinaTurnosFrontend: crearId('colaboracion', 3), // PENDIENTE
    camilaTurnosFrontend: crearId('colaboracion', 4), // PENDIENTE y anónima
    tomasTurnosDiseno: crearId('colaboracion', 5), // RECHAZADA
    martiTurnosDiseno: crearId('colaboracion', 6), // CANCELADA
    sinContactoTurnosDiseno: crearId('colaboracion', 7), // FINALIZADA, baja de la persona
    anaPortalFrontend: crearId('colaboracion', 8), // FINALIZADA por el cierre del proyecto
    valentinaPortalDocumentacion: crearId('colaboracion', 9), // FINALIZADA por el cierre
    martiPortalFrontend: crearId('colaboracion', 10), // CANCELADA por el cierre
    anaMapaDatos: crearId('colaboracion', 11), // PENDIENTE
    valentinaMapaFrontend: crearId('colaboracion', 12), // ACEPTADA
    luciaBibliotecas: crearId('colaboracion', 13), // ACEPTADA
    tomasMapaDatos: crearId('colaboracion', 14), // FINALIZADA, baja del colectivo
  },
  habilidad: {
    react: crearId('habilidad', 1),
    node: crearId('habilidad', 2),
    uxUi: crearId('habilidad', 3),
    testing: crearId('habilidad', 4),
    baseDeDatos: crearId('habilidad', 5),
    devops: crearId('habilidad', 6),
    accesibilidad: crearId('habilidad', 7),
    datos: crearId('habilidad', 8),
    mobile: crearId('habilidad', 9),
    documentacion: crearId('habilidad', 10),
  },
  mensaje: {
    anaDeComedorSinLeer: crearId('mensaje', 1),
    anaDeHuertaSinLeer: crearId('mensaje', 2),
    anaDeComedorLeido: crearId('mensaje', 3),
    anaDeBibliotecasLeido: crearId('mensaje', 4),
    luciaDeComedorSinLeer: crearId('mensaje', 5),
    luciaDeHuertaLeido: crearId('mensaje', 6),
  },
  usuario: {
    admin: crearId('usuario', 1),
    colectivoComedor: crearId('usuario', 2),
    colectivoHuerta: crearId('usuario', 3),
    colaboradoraAna: crearId('usuario', 4),
    colaboradoraLucia: crearId('usuario', 5),
  },
  /** Ids con forma válida que no existen en ningún fixture: para probar el 404. */
  inexistente: crearId('inexistente', 404),
});
