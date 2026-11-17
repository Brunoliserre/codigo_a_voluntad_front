import {
  ESTADOS_DE_PARTICIPACION,
  EstadoColaboracion,
  EstadoDeEnvio,
  EstadoEntregaExterna,
  EstadoProyecto,
} from './dominio.js';
import { db } from './estado.js';

/**
 * De las tablas de los fixtures a lo que responde la API: son los DTO de src/dtos/ del backend en origin/main
 * (39b0251), con los datos embebidos de X-04. Lo que depende de la fecha de hoy (`aceptaPostulaciones`) se
 * calcula al responder.
 */

// --- Cálculos de dominio ---

export const nombreVisible = (colaboradora) =>
  colaboradora.nickname ?? [colaboradora.nombre, colaboradora.apellido].filter(Boolean).join(' ');

/** La búsqueda del perfil, abierta y con la fecha de cierre (si hay) todavía no vencida. */
export const busquedaVigente = (perfil, hoy = new Date()) =>
  perfil.busquedaAbierta && (!perfil.busquedaHasta || new Date(perfil.busquedaHasta) >= hoy);

/** Un perfil recibe postulaciones si el proyecto está activo y la búsqueda del perfil está vigente. */
export const perfilAceptaPostulaciones = (proyecto, perfil, hoy = new Date()) =>
  proyecto.estado === EstadoProyecto.ACTIVO && busquedaVigente(perfil, hoy);

/** Un proyecto recibe postulaciones si alguno de sus perfiles las recibe. */
export const aceptaPostulaciones = (proyecto, hoy = new Date()) =>
  proyecto.perfiles.some((perfil) => perfilAceptaPostulaciones(proyecto, perfil, hoy));

/**
 * Porcentaje del último logro cargado, en el orden del array y no por fecha (`this.logros.at(-1)` en
 * proyecto.js del backend): un logro nuevo con una fecha vieja pasa a ser el avance. 0 si todavía no hay logros.
 */
export const porcentajeActual = (proyecto) => proyecto.logros.at(-1)?.porcentajeConcrecion ?? 0;

export const esParticipacion = (colaboracion) =>
  ESTADOS_DE_PARTICIPACION.includes(colaboracion.estado);

/**
 * Las participaciones por fecha de inicio ascendente (`findParticipaciones` del backend: `sort({ fechaInicio: 1 })`),
 * que es como salen GET /colaboraciones y las colaboraciones embebidas en el proyecto y en la colaboradora. Las
 * ACEPTADA y FINALIZADA siempre tienen fecha de inicio; con la misma fecha queda el orden de la tabla. No modifica
 * la lista.
 */
export const porFechaDeInicio = (colaboraciones) =>
  [...colaboraciones].sort((a, b) => a.fechaInicio.localeCompare(b.fechaInicio));

/** Cuántas personas ocupan hoy el cupo de un perfil (las ACEPTADAS). */
export const ocupantesDelPerfil = (perfilId) =>
  db.colaboraciones.filter(
    (c) => c.perfilId === perfilId && c.estado === EstadoColaboracion.ACEPTADA
  ).length;

const proyectoDe = (colaboracion) => db.proyectos.find((p) => p.id === colaboracion.proyectoId);
const perfilDe = (colaboracion) =>
  proyectoDe(colaboracion).perfiles.find((p) => p.id === colaboracion.perfilId);
const colaboradoraDe = (colaboracion) =>
  db.colaboradoras.find((c) => c.id === colaboracion.colaboradoraId);

// --- DTO ---

export const habilidadDTO = (habilidad) => ({
  id: habilidad.id,
  titulo: habilidad.titulo,
  codigo: habilidad.codigo,
  descripcion: habilidad.descripcion,
});

const habilidadesDeIds = (ids) =>
  ids
    .map((id) => db.habilidades.find((h) => h.id === id))
    .filter(Boolean)
    .map(habilidadDTO);

export const usuarioDTO = (usuario) => ({
  id: usuario.id,
  email: usuario.email,
  rol: usuario.rol,
  colectivoId: usuario.colectivoId,
  colaboradoraId: usuario.colaboradoraId,
});

export const colectivoDTO = (colectivo) => ({
  id: colectivo.id,
  nombre: colectivo.nombre,
  descripcion: colectivo.descripcion,
  tipoColectivo: colectivo.tipoColectivo,
  ubicacion: colectivo.ubicacion,
  alcanceNacional: colectivo.ubicacion === null,
});

/**
 * Colectivo embebido en el proyecto (X-04, origin/main 39b0251): `{ id, nombre, ubicacion }`, con `ubicacion: null`
 * si es de alcance nacional, para que Explorar no pida cada colectivo por separado.
 */
const colectivoResumen = (colectivoId) => {
  const colectivo = db.colectivos.find((c) => c.id === colectivoId);
  return colectivo
    ? { id: colectivo.id, nombre: colectivo.nombre, ubicacion: colectivo.ubicacion } // X-04
    : null;
};

/** `proyecto` es el dueño del perfil: `aceptaPostulaciones` depende también de su estado. */
export const perfilDTO = (perfil, proyecto) => ({
  id: perfil.id,
  descripcion: perfil.descripcion,
  compromiso: { unidad: perfil.compromiso.unidad, cantidad: perfil.compromiso.cantidad },
  modalidades: perfil.modalidades,
  cupo: perfil.cupo ?? null,
  busquedaAbierta: perfil.busquedaAbierta,
  busquedaHasta: perfil.busquedaHasta ?? null,
  aceptaPostulaciones: perfilAceptaPostulaciones(proyecto, perfil),
  habilidadesRequeridas: habilidadesDeIds(perfil.habilidadesRequeridasIds),
  habilidadesOpcionales: habilidadesDeIds(perfil.habilidadesOpcionalesIds),
});

export const logroDTO = (logro) => ({
  id: logro.id,
  descripcion: logro.descripcion,
  porcentajeConcrecion: logro.porcentajeConcrecion,
  fecha: logro.fecha,
});

export const proyectoDTO = (proyecto) => ({
  id: proyecto.id,
  titulo: proyecto.titulo,
  descripcion: proyecto.descripcion,
  estado: proyecto.estado,
  colectivoId: proyecto.colectivoId,
  colectivo: colectivoResumen(proyecto.colectivoId), // X-04
  enlaceSistema: proyecto.enlaceSistema,
  enlaceCodigoFuente: proyecto.enlaceCodigoFuente,
  aceptaPostulaciones: aceptaPostulaciones(proyecto),
  porcentajeActual: porcentajeActual(proyecto),
  perfiles: proyecto.perfiles.map((perfil) => perfilDTO(perfil, proyecto)),
  logros: proyecto.logros.map(logroDTO),
  // Quiénes participan (ACEPTADA, ocupan el perfil) o participaron (FINALIZADA). De una anónima se muestra
  // la contribución pero no quién la hizo (D7: «Persona anónima» ocupando el lugar)
  colaboraciones: porFechaDeInicio(
    db.colaboraciones.filter((c) => c.proyectoId === proyecto.id && esParticipacion(c))
  ).map((c) => ({
    id: c.id,
    estado: c.estado,
    perfilId: c.perfilId,
    anonima: c.anonima,
    colaboradora: c.anonima
      ? null
      : { id: c.colaboradoraId, nombreVisible: nombreVisible(colaboradoraDe(c)) },
    fechaInicio: c.fechaInicio,
    fechaFin: c.fechaFin,
  })),
});

const quienEs = (colaboracion) => {
  const colaboradora = colaboradoraDe(colaboracion);
  return { id: colaboradora.id, nombreVisible: nombreVisible(colaboradora) };
};

/** Colaboración tal como la ve la propia persona (con motivoBaja y bajaPor). Anónima: colaboradora null. */
export const colaboracionDTO = (colaboracion) => {
  const proyecto = proyectoDe(colaboracion);
  const perfil = perfilDe(colaboracion);
  return {
    id: colaboracion.id,
    estado: colaboracion.estado,
    fechaPostulacion: colaboracion.fechaPostulacion,
    fechaInicio: colaboracion.fechaInicio,
    fechaFin: colaboracion.fechaFin,
    motivoBaja: colaboracion.motivoBaja,
    bajaPor: colaboracion.bajaPor,
    anonima: colaboracion.anonima,
    proyecto: { id: proyecto.id, titulo: proyecto.titulo, estado: proyecto.estado },
    perfil: {
      id: perfil.id,
      descripcion: perfil.descripcion,
      compromiso: { unidad: perfil.compromiso.unidad, cantidad: perfil.compromiso.cantidad },
      modalidades: perfil.modalidades,
    },
    colaboradora: colaboracion.anonima ? null : quienEs(colaboracion),
  };
};

/** Vista pública (GET /colaboraciones): sin motivoBaja ni bajaPor. */
export const colaboracionPublicaDTO = (colaboracion) => {
  const publica = colaboracionDTO(colaboracion);
  delete publica.motivoBaja;
  delete publica.bajaPor;
  return publica;
};

/**
 * Vista del colectivo dueño del proyecto (GET /proyectos/:id/postulaciones y sus cambios de estado).
 *  - D6: una postulación con nombre visible muestra el nombre (con enlace al perfil público); una anónima no,
 *    y la tarjeta dice «Postulación anónima N».
 *  - D7 / X-08: una anónima ya aceptada se le revela al colectivo dueño (nombre y contacto); hacia el público
 *    sigue siendo «Persona anónima». X-08 está resuelto en origin/main (39b0251, revela al aceptar). Lo que sigue pendiente
 *    es la identidad de la pendiente no anónima (decisión 27).
 *  - `postulante`: habilidades y presentación para evaluar.
 */
export const colaboracionParaElColectivoDTO = (colaboracion) => {
  const colaboradora = colaboradoraDe(colaboracion);
  const reveladaAlColectivo = !colaboracion.anonima || colaboracion.fechaInicio !== null; // D6, D7, X-08
  return {
    ...colaboracionDTO(colaboracion),
    colaboradora: reveladaAlColectivo ? quienEs(colaboracion) : null,
    postulante: {
      habilidades: habilidadesDeIds(colaboradora.habilidadIds),
      presentacion: colaboradora.presentacion,
    },
  };
};

/**
 * Perfil público de la colaboradora. Solo el tipo de cada medio de contacto (el valor es privado). Sus
 * colaboraciones son las participaciones con nombre visible: las postulaciones en curso y las anónimas no
 * figuran, para no revelar a quién corresponde una anónima.
 */
export const colaboradoraDTO = (colaboradora) => ({
  id: colaboradora.id,
  nombre: colaboradora.nombre,
  apellido: colaboradora.apellido,
  nickname: colaboradora.nickname,
  nombreVisible: nombreVisible(colaboradora),
  cuentaGithub: colaboradora.cuentaGithub,
  cuentaGitlab: colaboradora.cuentaGitlab,
  presentacion: colaboradora.presentacion,
  aceptaMensajesInternos: colaboradora.aceptaMensajesInternos,
  aceptaNotificacionesExternas: colaboradora.aceptaNotificacionesExternas,
  medioPreferido: colaboradora.medioPreferido,
  mediosDeContacto: colaboradora.mediosDeContacto.map((medio) => ({ tipo: medio.tipo })),
  pronombres: colaboradora.pronombres.map((p) => ({
    pronombre: p.pronombre,
    otroPronombre: p.otroPronombre ?? null,
  })),
  habilidades: habilidadesDeIds(colaboradora.habilidadIds),
  colaboraciones: porFechaDeInicio(
    db.colaboraciones.filter(
      (c) => c.colaboradoraId === colaboradora.id && esParticipacion(c) && !c.anonima
    )
  ).map((c) => ({
    id: c.id,
    estado: c.estado,
    proyectoId: c.proyectoId,
    proyectoTitulo: proyectoDe(c).titulo,
    perfilDescripcion: perfilDe(c)?.descripcion ?? null,
    fechaInicio: c.fechaInicio,
    fechaFin: c.fechaFin,
  })),
});

/** Único lugar donde sale el valor de cada medio de contacto. */
export const contactoDTO = (colaboradora) => ({
  colaboradoraId: colaboradora.id,
  nombreVisible: nombreVisible(colaboradora),
  medioPreferido: colaboradora.medioPreferido,
  mediosDeContacto: colaboradora.mediosDeContacto.map((m) => ({ tipo: m.tipo, valor: m.valor })),
});

const estadoEntregaExterna = (intentos) => {
  if (intentos.length === 0) return EstadoEntregaExterna.NO_APLICA;
  return intentos.some((i) => i.estado === EstadoDeEnvio.ENVIADO)
    ? EstadoEntregaExterna.ENVIADA
    : EstadoEntregaExterna.FALLIDA;
};

/**
 * Mensaje interno con los datos embebidos de X-04 (origin/main 39b0251): el colectivo y el proyecto (título) y el
 * perfil, para mostrar la bandeja sin pedir cada uno por separado. Son null si ya no existen.
 */
export const mensajeDTO = (mensaje) => {
  const colectivo = db.colectivos.find((c) => c.id === mensaje.colectivoId);
  const proyecto = db.proyectos.find((p) => p.id === mensaje.proyectoId);
  const perfil = mensaje.perfilId
    ? proyecto?.perfiles.find((p) => p.id === mensaje.perfilId)
    : null;
  return {
    id: mensaje.id,
    colectivoId: mensaje.colectivoId,
    proyectoId: mensaje.proyectoId,
    perfilId: mensaje.perfilId,
    enviadoPorId: mensaje.enviadoPorId,
    colectivo: colectivo ? { id: colectivo.id, nombre: colectivo.nombre } : null, // X-04
    proyecto: proyecto ? { id: proyecto.id, titulo: proyecto.titulo } : null, // X-04
    perfil: perfil ? { id: perfil.id, descripcion: perfil.descripcion } : null, // X-04
    contenido: mensaje.contenido,
    fecha: mensaje.fecha,
    leido: mensaje.leido,
    envioExterno: {
      estado: estadoEntregaExterna(mensaje.intentos),
      intentos: mensaje.intentos.map((i) => ({ medio: i.medio, estado: i.estado, fecha: i.fecha })),
    },
  };
};

/**
 * Lo que responde GET /colaboradoras/:id/mensajes/no-leidos (X-11): solo la cantidad. El backend no tiene DTO para
 * esto (`mensajeService.contarNoLeidos` devuelve `{ total }`); acá se centraliza la forma.
 */
export const noLeidosDTO = (mensajes, colaboradoraId) => ({
  total: mensajes.filter((m) => m.colaboradoraId === colaboradoraId && !m.leido).length,
});

export const provinciaDTO = (provincia) => ({ id: provincia.id, nombre: provincia.nombre });
export const localidadDTO = (localidad) => ({
  id: localidad.id,
  nombre: localidad.nombre,
  municipio: localidad.municipio ? { ...localidad.municipio } : null,
});

/**
 * Las cifras de la portada (GET /api/cifras, X-12 en origin/dev del backend: `obtenerCifras` de cifras.service.js).
 * Solo conteos: proyectos en estado ACTIVO, colectivos, personas registradas para colaborar y participaciones
 * (ACEPTADA o FINALIZADA; las postulaciones pendientes, rechazadas o canceladas no cuentan). Una base vacía da todo 0.
 */
export const cifrasDTO = () => ({
  proyectosActivos: db.proyectos.filter((p) => p.estado === EstadoProyecto.ACTIVO).length,
  colectivos: db.colectivos.length,
  colaboradoras: db.colaboradoras.length,
  colaboraciones: db.colaboraciones.filter(esParticipacion).length,
});
