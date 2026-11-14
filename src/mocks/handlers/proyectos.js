import { EstadoColaboracion, EstadoProyecto, OrigenBaja, Rol } from '../dominio.js';
import { db, nuevoId } from '../estado.js';
import * as esquemas from '../esquemas.js';
import {
  buscarPorId,
  eliminar,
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
  sinContenido,
  validar,
} from '../respuestas.js';
import {
  aceptaPostulaciones,
  colaboracionParaElColectivoDTO,
  colaboracionDTO,
  logroDTO,
  ocupantesDelPerfil,
  perfilDTO,
  proyectoDTO,
} from '../serializadores.js';
import { exigirDuenoDelProyecto, exigirRol } from '../sesion.js';

/** Proyectos, sus perfiles y logros, y las postulaciones que recibe. */

const ahora = () => new Date().toISOString();
const ordenadosPorId = (lista) => [...lista].sort((a, b) => a.id.localeCompare(b.id));

/** Filtros de GET /proyectos y GET /colectivos/:id/proyectos: q, habilidades, estado y aceptaPostulaciones. */
export function filtrarProyectos(
  proyectos,
  { q, habilidades, estado, aceptaPostulaciones: acepta }
) {
  const buscado = q ? normalizar(q) : null;
  return ordenadosPorId(proyectos).filter((proyecto) => {
    if (buscado && !normalizar(`${proyecto.titulo} ${proyecto.descripcion}`).includes(buscado)) {
      return false;
    }
    if (estado && proyecto.estado !== estado) return false;
    if (acepta !== undefined && aceptaPostulaciones(proyecto) !== acepta) return false;
    if (habilidades) {
      // Los que requieren al menos una de esas habilidades en algún perfil; un código inexistente no coincide
      const codigos = proyecto.perfiles.flatMap((perfil) =>
        perfil.habilidadesRequeridasIds.map((id) => db.habilidades.find((h) => h.id === id)?.codigo)
      );
      if (!habilidades.some((codigo) => codigos.includes(codigo))) return false;
    }
    return true;
  });
}

/**
 * Da de baja una colaboración aceptada: queda FINALIZADA con su motivo y su origen, libera el cupo y alcanza a
 * todo el proyecto (las otras de la misma persona en él: las aceptadas se finalizan y las pendientes se cancelan).
 */
export function darDeBaja(colaboracion, origen, motivo) {
  const fecha = ahora();
  for (const otra of db.colaboraciones) {
    if (otra.proyectoId !== colaboracion.proyectoId) continue;
    if (otra.colaboradoraId !== colaboracion.colaboradoraId) continue;
    if (otra.id === colaboracion.id || otra.estado === EstadoColaboracion.ACEPTADA) {
      otra.estado = EstadoColaboracion.FINALIZADA;
      otra.fechaFin = fecha;
      otra.bajaPor = origen;
      otra.motivoBaja = otra.id === colaboracion.id ? (motivo ?? null) : null;
    } else if (otra.estado === EstadoColaboracion.PENDIENTE) {
      otra.estado = EstadoColaboracion.CANCELADA;
      otra.fechaFin = fecha;
      otra.bajaPor = origen;
    }
  }
}

/**
 * Finalizar un proyecto cierra lo que seguía en pie con bajaPor CIERRE_DEL_PROYECTO: las aceptadas quedan
 * FINALIZADAS (figuran como participación) y las pendientes CANCELADAS. X-07 / D10: en origin/dev las pendientes
 * todavía quedan abiertas; es la cascada que Tomás tiene que cerrar.
 */
function finalizarProyecto(proyecto) {
  proyecto.estado = EstadoProyecto.FINALIZADO;
  const fecha = ahora();
  for (const c of db.colaboraciones) {
    if (c.proyectoId !== proyecto.id) continue;
    if (c.estado === EstadoColaboracion.ACEPTADA) c.estado = EstadoColaboracion.FINALIZADA;
    else if (c.estado === EstadoColaboracion.PENDIENTE) c.estado = EstadoColaboracion.CANCELADA;
    else continue;
    c.fechaFin = fecha;
    c.bajaPor = OrigenBaja.CIERRE_DEL_PROYECTO; // X-07
  }
}

const sinHabilidadesInexistentes = (ids) =>
  ids.filter((id) => db.habilidades.some((h) => h.id === id));

// Los ids de habilidades que no corresponden a ninguna se ignoran, como en el backend
const perfilNuevo = (datos) => ({
  id: nuevoId(),
  descripcion: datos.descripcion,
  compromiso: datos.compromiso,
  modalidades: datos.modalidades,
  cupo: datos.cupo ?? null,
  habilidadesRequeridasIds: sinHabilidadesInexistentes(datos.habilidadesRequeridasIds),
  habilidadesOpcionalesIds: sinHabilidadesInexistentes(datos.habilidadesOpcionalesIds),
});

const proyectoPublico = (id) => buscarPorId(db.proyectos, idDe(id), 'el proyecto');

function noFinalizado(proyecto) {
  if (proyecto.estado === EstadoProyecto.FINALIZADO) fallar('PROYECTO_FINALIZADO');
}

/** Una convocatoria abierta no puede tener una fecha de cierre que ya pasó (422). */
function validarCierre(proyecto) {
  if (
    proyecto.busquedaAbierta &&
    proyecto.busquedaHasta &&
    new Date(proyecto.busquedaHasta) < new Date()
  ) {
    fallar('FECHA_DE_CIERRE_VENCIDA');
  }
}

const perfilDe = (proyecto, perfilId) => {
  const perfil = proyecto.perfiles.find((p) => p.id === idDe(perfilId, 'perfilId'));
  if (!perfil)
    fallar('NO_ENCONTRADO', `No existe el perfil ${perfilId} en el proyecto ${proyecto.id}`);
  return perfil;
};

const logroDe = (proyecto, logroId) => {
  const logro = proyecto.logros.find((l) => l.id === idDe(logroId, 'logroId'));
  if (!logro)
    fallar('NO_ENCONTRADO', `No existe el logro ${logroId} en el proyecto ${proyecto.id}`);
  return logro;
};

const colaboracionesDe = (proyectoId) =>
  db.colaboraciones.filter((c) => c.proyectoId === proyectoId);

export const handlersDeProyectos = [
  get('/proyectos', ({ request }) => {
    const consulta = leerConsulta(request, esquemas.consultaProyectos);
    return json(paginar(filtrarProyectos(db.proyectos, consulta).map(proyectoDTO), consulta));
  }),

  post('/proyectos', async ({ request }) => {
    const usuario = exigirRol(Rol.COLECTIVO);
    const datos = validar(esquemas.crearProyecto, await leerJson(request));
    const proyecto = {
      id: nuevoId(),
      titulo: datos.titulo,
      descripcion: datos.descripcion,
      estado: EstadoProyecto.ACTIVO,
      colectivoId: usuario.colectivoId,
      enlaceSistema: datos.enlaceSistema ?? null,
      enlaceCodigoFuente: datos.enlaceCodigoFuente ?? null,
      busquedaAbierta: datos.busquedaAbierta,
      busquedaHasta: datos.busquedaHasta ?? null,
      perfiles: datos.perfiles.map(perfilNuevo),
      logros: [],
    };
    db.proyectos.push(proyecto);
    return json(proyectoDTO(proyecto), 201);
  }),

  get('/proyectos/:id', ({ params }) => json(proyectoDTO(proyectoPublico(params.id)))),

  patch('/proyectos/:id', async ({ request, params }) => {
    const { proyecto } = exigirDuenoDelProyecto(idDe(params.id));
    const datos = validar(esquemas.actualizarProyecto, await leerJson(request));
    // Volver a finalizarlo, con solo `estado: FINALIZADO`, responde 200 y cierra lo que haya quedado en pie;
    // cualquier otro cambio en un proyecto finalizado responde 409
    const soloFinalizar =
      Object.keys(datos).length === 1 && datos.estado === EstadoProyecto.FINALIZADO;
    if (proyecto.estado === EstadoProyecto.FINALIZADO && !soloFinalizar)
      fallar('PROYECTO_FINALIZADO');

    const { estado, ...cambios } = datos;
    const siguiente = { ...proyecto, ...cambios };
    if (!soloFinalizar) validarCierre(siguiente);
    Object.assign(proyecto, cambios);
    if (estado === EstadoProyecto.FINALIZADO) finalizarProyecto(proyecto);
    return json(proyectoDTO(proyecto));
  }),

  // --- Perfiles ---
  // Son una lista corta que ya viene dentro del proyecto: no se pagina
  get('/proyectos/:id/perfiles', ({ params }) =>
    json(proyectoPublico(params.id).perfiles.map(perfilDTO))
  ),

  post('/proyectos/:id/perfiles', async ({ request, params }) => {
    const { proyecto } = exigirDuenoDelProyecto(idDe(params.id));
    const datos = validar(esquemas.crearPerfil, await leerJson(request));
    noFinalizado(proyecto);
    const perfil = perfilNuevo(datos);
    proyecto.perfiles.push(perfil);
    return json(perfilDTO(perfil), 201);
  }),

  get('/proyectos/:id/perfiles/:perfilId', ({ params }) =>
    json(perfilDTO(perfilDe(proyectoPublico(params.id), params.perfilId)))
  ),

  patch('/proyectos/:id/perfiles/:perfilId', async ({ request, params }) => {
    const { proyecto } = exigirDuenoDelProyecto(idDe(params.id));
    const perfil = perfilDe(proyecto, params.perfilId);
    const datos = validar(esquemas.actualizarPerfil, await leerJson(request));
    noFinalizado(proyecto);
    if (typeof datos.cupo === 'number' && datos.cupo < ocupantesDelPerfil(perfil.id)) {
      fallar('CUPO_MENOR_QUE_ACEPTADAS');
    }
    const { habilidadesRequeridasIds, habilidadesOpcionalesIds, ...resto } = datos;
    Object.assign(perfil, resto);
    if (habilidadesRequeridasIds) {
      perfil.habilidadesRequeridasIds = sinHabilidadesInexistentes(habilidadesRequeridasIds);
    }
    if (habilidadesOpcionalesIds) {
      perfil.habilidadesOpcionalesIds = sinHabilidadesInexistentes(habilidadesOpcionalesIds);
    }
    return json(perfilDTO(perfil));
  }),

  // No se puede quitar un perfil que tenga colaboraciones, sea cual sea su estado
  eliminar('/proyectos/:id/perfiles/:perfilId', ({ params }) => {
    const { proyecto } = exigirDuenoDelProyecto(idDe(params.id));
    const perfil = perfilDe(proyecto, params.perfilId);
    if (db.colaboraciones.some((c) => c.perfilId === perfil.id))
      fallar('PERFIL_CON_COLABORACIONES');
    proyecto.perfiles = proyecto.perfiles.filter((p) => p.id !== perfil.id);
    return sinContenido();
  }),

  // --- Logros ---
  get('/proyectos/:id/logros', ({ params }) =>
    json(proyectoPublico(params.id).logros.map(logroDTO))
  ),

  post('/proyectos/:id/logros', async ({ request, params }) => {
    const { proyecto } = exigirDuenoDelProyecto(idDe(params.id));
    const datos = validar(esquemas.crearLogro, await leerJson(request));
    const logro = {
      id: nuevoId(),
      descripcion: datos.descripcion,
      porcentajeConcrecion: datos.porcentajeConcrecion,
      fecha: datos.fecha ?? ahora(),
    };
    proyecto.logros.push(logro);
    return json(logroDTO(logro), 201);
  }),

  get('/proyectos/:id/logros/:logroId', ({ params }) =>
    json(logroDTO(logroDe(proyectoPublico(params.id), params.logroId)))
  ),

  patch('/proyectos/:id/logros/:logroId', async ({ request, params }) => {
    const { proyecto } = exigirDuenoDelProyecto(idDe(params.id));
    const logro = logroDe(proyecto, params.logroId);
    Object.assign(logro, validar(esquemas.actualizarLogro, await leerJson(request)));
    return json(logroDTO(logro));
  }),

  eliminar('/proyectos/:id/logros/:logroId', ({ params }) => {
    const { proyecto } = exigirDuenoDelProyecto(idDe(params.id));
    const logro = logroDe(proyecto, params.logroId);
    proyecto.logros = proyecto.logros.filter((l) => l.id !== logro.id);
    return sinContenido();
  }),

  // --- Postulaciones ---

  // Solo el colectivo dueño. Las evalúa con las habilidades y la presentación de la persona (`postulante`).
  // X-02: hoy devuelve la lista completa; con el contrato final es un listado paginado
  get('/proyectos/:id/postulaciones', ({ request, params }) => {
    const { proyecto } = exigirDuenoDelProyecto(idDe(params.id));
    const consulta = leerConsulta(request, esquemas.consultaPaginada);
    const recibidas = colaboracionesDe(proyecto.id).sort((a, b) =>
      b.fechaPostulacion.localeCompare(a.fechaPostulacion)
    );
    return json(paginar(recibidas.map(colaboracionParaElColectivoDTO), consulta));
  }),

  // D5: la anónima es opcional. D8: una sola pantalla de confirmación. La postulación nace PENDIENTE
  post('/proyectos/:id/postulaciones', async ({ request, params }) => {
    const usuario = exigirRol(Rol.COLABORADORA);
    const proyecto = proyectoPublico(params.id);
    const datos = validar(esquemas.postularse, await leerJson(request));
    const perfil = proyecto.perfiles.find((p) => p.id === datos.perfilId);
    if (!perfil)
      fallar(
        'NO_ENCONTRADO',
        `No existe el perfil ${datos.perfilId} en el proyecto ${proyecto.id}`
      );
    const colaboradora = buscarPorId(db.colaboradoras, usuario.colaboradoraId, 'la colaboradora');

    noFinalizado(proyecto);
    if (!aceptaPostulaciones(proyecto)) fallar('BUSQUEDA_CERRADA');

    const suyas = colaboracionesDe(proyecto.id).filter((c) => c.colaboradoraId === colaboradora.id);
    if (suyas.some((c) => c.estado === EstadoColaboracion.RECHAZADA))
      fallar('POSTULACION_RECHAZADA');
    if (
      suyas.some(
        (c) =>
          c.estado === EstadoColaboracion.FINALIZADA && c.bajaPor !== OrigenBaja.CIERRE_DEL_PROYECTO
      )
    ) {
      fallar('POSTULACION_DADA_DE_BAJA');
    }
    const enCurso = [EstadoColaboracion.PENDIENTE, EstadoColaboracion.ACEPTADA];
    if (suyas.some((c) => c.perfilId === perfil.id && enCurso.includes(c.estado))) {
      fallar('POSTULACION_EN_CURSO');
    }
    const tiene = (id) => colaboradora.habilidadIds.includes(id);
    if (!perfil.habilidadesRequeridasIds.some(tiene)) {
      const codigos = perfil.habilidadesRequeridasIds
        .map((id) => db.habilidades.find((h) => h.id === id)?.codigo)
        .join(', ');
      fallar(
        'HABILIDAD_INCOMPATIBLE',
        `La colaboradora no cuenta con ninguna de las habilidades requeridas: ${codigos}`
      );
    }

    const colaboracion = {
      id: nuevoId(),
      proyectoId: proyecto.id,
      perfilId: perfil.id,
      colaboradoraId: colaboradora.id,
      estado: EstadoColaboracion.PENDIENTE,
      anonima: datos.anonima,
      fechaPostulacion: ahora(),
      fechaInicio: null,
      fechaFin: null,
      motivoBaja: null,
      bajaPor: null,
    };
    db.colaboraciones.push(colaboracion);
    return json(colaboracionDTO(colaboracion), 201);
  }),

  // ACEPTADA respeta el cupo del perfil. FINALIZADA da de baja a la persona de todo el proyecto, libera el cupo,
  // le quita el acceso al contacto y le impide volver a postularse. Rechazar y dar de baja son permanentes
  patch('/proyectos/:id/postulaciones/:postulacionId', async ({ request, params }) => {
    const { proyecto } = exigirDuenoDelProyecto(idDe(params.id));
    const postulacionId = idDe(params.postulacionId, 'postulacionId');
    const cambio = validar(esquemas.resolverDelColectivo, await leerJson(request));
    const colaboracion = colaboracionesDe(proyecto.id).find((c) => c.id === postulacionId);
    if (!colaboracion) {
      fallar(
        'NO_ENCONTRADO',
        `No existe la postulación ${postulacionId} en el proyecto ${proyecto.id}`
      );
    }
    noFinalizado(proyecto);

    const { PENDIENTE, ACEPTADA, RECHAZADA, FINALIZADA } = EstadoColaboracion;
    const desde = cambio.estado === FINALIZADA ? ACEPTADA : PENDIENTE;
    if (colaboracion.estado !== desde) {
      const accion = { [ACEPTADA]: 'aceptar', [RECHAZADA]: 'rechazar', [FINALIZADA]: 'finalizar' }[
        cambio.estado
      ];
      fallar(
        'ESTADO_COLABORACION_INVALIDO',
        `No se puede ${accion} una colaboración en estado ${colaboracion.estado}`
      );
    }

    if (cambio.estado === ACEPTADA) {
      const perfil = proyecto.perfiles.find((p) => p.id === colaboracion.perfilId);
      if (perfil.cupo !== null && ocupantesDelPerfil(perfil.id) >= perfil.cupo)
        fallar('CUPO_COMPLETO');
      colaboracion.estado = ACEPTADA;
      colaboracion.fechaInicio = ahora();
    } else if (cambio.estado === RECHAZADA) {
      colaboracion.estado = RECHAZADA;
    } else {
      darDeBaja(colaboracion, OrigenBaja.COLECTIVO, cambio.motivo);
    }
    return json(colaboracionParaElColectivoDTO(colaboracion));
  }),
];
