import {
  EstadoColaboracion,
  EstadoProyecto,
  ORDENES,
  ORDENES_DE_PROYECTOS,
  OrigenBaja,
  Rol,
} from '../dominio.js';
import { db, nuevoId } from '../estado.js';
import * as esquemas from '../esquemas.js';
import {
  buscarPorId,
  buscarReferencia,
  eliminar,
  exigirHabilidades,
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
  sinContenido,
  validar,
} from '../respuestas.js';
import {
  aceptaPostulaciones,
  busquedaVigente,
  perfilAceptaPostulaciones,
  colaboracionParaElColectivoDTO,
  colaboracionDTO,
  logroDTO,
  ocupantesDelPerfil,
  perfilDTO,
  porcentajeActual,
  proyectoDTO,
} from '../serializadores.js';
import { exigirDuenoDelProyecto, exigirRol, usuarioActual } from '../sesion.js';

/** Proyectos, sus perfiles y logros, y las postulaciones que recibe. */

const ahora = () => new Date().toISOString();

/**
 * ¿El proyecto es de un colectivo que actúa en esa provincia? Lo son los de la provincia y los de alcance nacional
 * (`ubicacion: null`), que actúan en todas (`findIdsByProvincia` del backend). El id es el de Geo, como texto
 * ('14'): una provincia que no existe no es un error, solo deja los nacionales.
 */
const actuaEnLaProvincia = (proyecto, provincia) => {
  const colectivo = db.colectivos.find((c) => c.id === proyecto.colectivoId);
  if (!colectivo) return false;
  return colectivo.ubicacion === null || String(colectivo.ubicacion.provincia.id) === provincia;
};

/**
 * Filtros de GET /proyectos y GET /colectivos/:id/proyectos: q, habilidades, estado, aceptaPostulaciones y
 * provincia. Conserva el orden de la tabla (el de alta): el orden del listado (`?orden=`) lo aplica `ordenar`.
 */
export function filtrarProyectos(
  proyectos,
  { q, habilidades, estado, aceptaPostulaciones: acepta, provincia }
) {
  const buscado = q ? normalizar(q) : null;
  return proyectos.filter((proyecto) => {
    // El texto se busca en cada campo por separado, no en los dos pegados (`contieneTexto(['titulo', 'descripcion'])`)
    if (
      buscado &&
      !normalizar(proyecto.titulo).includes(buscado) &&
      !normalizar(proyecto.descripcion).includes(buscado)
    ) {
      return false;
    }
    if (estado && proyecto.estado !== estado) return false;
    if (acepta !== undefined && aceptaPostulaciones(proyecto) !== acepta) return false;
    if (provincia && !actuaEnLaProvincia(proyecto, provincia)) return false;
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
 * Ordena los proyectos como `findAll` del backend (`feat/orden-de-proyectos`): `recientes` y `antiguos` por orden de
 * alta; `titulo` de la A a la Z sin distinguir mayúsculas pero sí acentos como desempate (`collation` es, fuerza 2);
 * `avance` el que más avanzó primero; `cierre` primero el que antes cierra la búsqueda de uno de sus perfiles
 * abiertos, después los que buscan sin fecha y al final los que ya no buscan. Todos desempatan igual: el más reciente primero. No modifica la lista.
 */
export function ordenarProyectos(proyectos, orden = ORDENES.RECIENTES, hoy = new Date()) {
  const recientes = ordenar(proyectos, ORDENES.RECIENTES);
  if (orden === ORDENES_DE_PROYECTOS.RECIENTES || orden === ORDENES_DE_PROYECTOS.ANTIGUOS) {
    return ordenar(proyectos, orden);
  }
  // sort es estable: lo que empata conserva el orden de `recientes`
  // La búsqueda de un proyecto cierra cuando cierra su primer perfil abierto: 0 si alguno tiene una fecha por
  // delante, 1 si busca sin fecha y 2 si ningún perfil busca
  const proximoCierre = (proyecto) => {
    const abiertos = proyecto.perfiles.filter((perfil) => busquedaVigente(perfil, hoy));
    const fechas = abiertos
      .filter((perfil) => perfil.busquedaHasta)
      .map((p) => +new Date(p.busquedaHasta));
    return {
      rango: fechas.length > 0 ? 0 : abiertos.length > 0 ? 1 : 2,
      fecha: Math.min(...fechas),
    };
  };
  const comparar = {
    [ORDENES_DE_PROYECTOS.TITULO]: (a, b) =>
      a.titulo.localeCompare(b.titulo, 'es', { sensitivity: 'accent' }),
    [ORDENES_DE_PROYECTOS.AVANCE]: (a, b) => porcentajeActual(b) - porcentajeActual(a),
    [ORDENES_DE_PROYECTOS.CIERRE]: (a, b) => {
      const cierreA = proximoCierre(a);
      const cierreB = proximoCierre(b);
      if (cierreA.rango !== cierreB.rango) return cierreA.rango - cierreB.rango;
      // Con fecha, la más cercana primero; sin fecha (o sin perfiles abiertos) empatan
      return cierreA.rango === 0 ? cierreA.fecha - cierreB.fecha : 0;
    },
  }[orden];
  return comparar ? recientes.sort(comparar) : recientes;
}

/**
 * Solo el colectivo dueño ve `pendientes`: cuántas postulaciones PENDIENTE tiene el proyecto (0 si no tiene, nunca
 * null). Para cualquier otro, o sin sesión, la clave no existe. Como el backend, en GET /colectivos/:id/proyectos
 * y GET /proyectos/:id (`feat/pendientes-en-proyecto`); el listado general no la trae.
 */
export function conPendientesParaElDueno(dto, proyecto) {
  const usuario = usuarioActual();
  if (!usuario?.colectivoId || usuario.colectivoId !== proyecto.colectivoId) return dto;
  const pendientes = db.colaboraciones.filter(
    (c) => c.proyectoId === proyecto.id && c.estado === EstadoColaboracion.PENDIENTE
  ).length;
  return { ...dto, pendientes };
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
      // Como `desanotar` del backend: cancela con `cancelar(fecha)`, que no toca bajaPor. Solo el cierre del
      // proyecto le pone CIERRE_DEL_PROYECTO a una cancelada
      otra.estado = EstadoColaboracion.CANCELADA;
      otra.fechaFin = fecha;
    }
  }
}

/**
 * Finalizar un proyecto cierra lo que seguía en pie con bajaPor CIERRE_DEL_PROYECTO: las aceptadas quedan
 * FINALIZADAS (figuran como participación) y las pendientes CANCELADAS. X-07 está resuelto en origin/main (39b0251,
 * `cerrarPorFinDelProyecto`): el proyecto se guarda primero y después se cierran las colaboraciones.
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

// Una habilidad que no existe corta con 400 DATOS_INVALIDOS sin `errores[]` (`construirPerfil` del backend)
function perfilNuevo(datos) {
  exigirHabilidades(datos.habilidadesRequeridasIds);
  exigirHabilidades(datos.habilidadesOpcionalesIds);
  return {
    id: nuevoId(),
    descripcion: datos.descripcion,
    compromiso: datos.compromiso,
    modalidades: datos.modalidades,
    cupo: datos.cupo ?? null,
    busquedaAbierta: datos.busquedaAbierta,
    busquedaHasta: datos.busquedaHasta ?? null,
    habilidadesRequeridasIds: datos.habilidadesRequeridasIds,
    habilidadesOpcionalesIds: datos.habilidadesOpcionalesIds,
  };
}

const proyectoPublico = (id) => buscarPorId(db.proyectos, idDe(id), 'el proyecto');

function noFinalizado(proyecto) {
  if (proyecto.estado === EstadoProyecto.FINALIZADO) fallar('PROYECTO_FINALIZADO');
}

/** La búsqueda de un perfil abierta no puede tener una fecha de cierre que ya pasó (422). */
function validarCierre(perfil) {
  if (
    perfil.busquedaAbierta &&
    perfil.busquedaHasta &&
    new Date(perfil.busquedaHasta) < new Date()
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
    const proyectos = ordenarProyectos(filtrarProyectos(db.proyectos, consulta), consulta.orden);
    return json(
      paginar(
        proyectos.map((proyecto) => proyectoDTO(proyecto)),
        consulta
      )
    );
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
      perfiles: datos.perfiles.map(perfilNuevo),
      logros: [],
    };
    db.proyectos.push(proyecto);
    return json(proyectoDTO(proyecto), 201);
  }),

  get('/proyectos/:id', ({ params }) => {
    const proyecto = proyectoPublico(params.id);
    return json(conPendientesParaElDueno(proyectoDTO(proyecto), proyecto));
  }),

  patch('/proyectos/:id', async ({ request, params }) => {
    const { proyecto } = exigirDuenoDelProyecto(params.id);
    const datos = validar(esquemas.actualizarProyecto, await leerJson(request));
    // Volver a finalizarlo, con solo `estado: FINALIZADO`, responde 200 y cierra lo que haya quedado en pie;
    // cualquier otro cambio en un proyecto finalizado responde 409
    const soloFinalizar =
      Object.keys(datos).length === 1 && datos.estado === EstadoProyecto.FINALIZADO;
    if (proyecto.estado === EstadoProyecto.FINALIZADO && !soloFinalizar)
      fallar('PROYECTO_FINALIZADO');

    const { estado, ...cambios } = datos;
    Object.assign(proyecto, cambios);
    if (estado === EstadoProyecto.FINALIZADO) finalizarProyecto(proyecto);
    return json(proyectoDTO(proyecto));
  }),

  // --- Perfiles ---
  // Son una lista corta que ya viene dentro del proyecto: no se pagina
  get('/proyectos/:id/perfiles', ({ params }) =>
    json(
      proyectoPublico(params.id).perfiles.map((perfil) =>
        perfilDTO(perfil, proyectoPublico(params.id))
      )
    )
  ),

  post('/proyectos/:id/perfiles', async ({ request, params }) => {
    const { proyecto } = exigirDuenoDelProyecto(params.id);
    const datos = validar(esquemas.crearPerfil, await leerJson(request));
    noFinalizado(proyecto);
    const perfil = perfilNuevo(datos);
    proyecto.perfiles.push(perfil);
    return json(perfilDTO(perfil, proyecto), 201);
  }),

  get('/proyectos/:id/perfiles/:perfilId', ({ params }) =>
    json(
      perfilDTO(perfilDe(proyectoPublico(params.id), params.perfilId), proyectoPublico(params.id))
    )
  ),

  patch('/proyectos/:id/perfiles/:perfilId', async ({ request, params }) => {
    const { proyecto } = exigirDuenoDelProyecto(params.id);
    // Como el controlador del backend: los ids de la URL y el cuerpo se validan (400) antes de buscar el perfil (404)
    idDe(params.perfilId, 'perfilId');
    const datos = validar(esquemas.actualizarPerfil, await leerJson(request));
    const perfil = perfilDe(proyecto, params.perfilId);
    noFinalizado(proyecto);
    if (typeof datos.cupo === 'number' && datos.cupo < ocupantesDelPerfil(perfil.id)) {
      fallar('CUPO_MENOR_QUE_ACEPTADAS');
    }
    // Se validan todas antes de tocar nada, para que un 400 no deje el perfil a medio modificar
    const { habilidadesRequeridasIds, habilidadesOpcionalesIds, ...resto } = datos;
    if (habilidadesRequeridasIds) exigirHabilidades(habilidadesRequeridasIds);
    if (habilidadesOpcionalesIds) exigirHabilidades(habilidadesOpcionalesIds);
    // Cambiar solo la fecha no abre una búsqueda cerrada; la fecha vencida se valida solo si el pedido toca la búsqueda
    const tocaLaBusqueda = datos.busquedaAbierta !== undefined || datos.busquedaHasta !== undefined;
    if (tocaLaBusqueda) validarCierre({ ...perfil, ...resto });
    Object.assign(perfil, resto);
    if (habilidadesRequeridasIds) perfil.habilidadesRequeridasIds = habilidadesRequeridasIds;
    if (habilidadesOpcionalesIds) perfil.habilidadesOpcionalesIds = habilidadesOpcionalesIds;
    return json(perfilDTO(perfil, proyecto));
  }),

  // No se puede quitar un perfil que tenga colaboraciones, sea cual sea su estado
  eliminar('/proyectos/:id/perfiles/:perfilId', ({ params }) => {
    const { proyecto } = exigirDuenoDelProyecto(params.id);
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
    const { proyecto } = exigirDuenoDelProyecto(params.id);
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
    const { proyecto } = exigirDuenoDelProyecto(params.id);
    // Igual que en el perfil: el cuerpo se valida (400) antes de buscar el logro (404)
    idDe(params.logroId, 'logroId');
    const datos = validar(esquemas.actualizarLogro, await leerJson(request));
    const logro = logroDe(proyecto, params.logroId);
    Object.assign(logro, datos);
    return json(logroDTO(logro));
  }),

  eliminar('/proyectos/:id/logros/:logroId', ({ params }) => {
    const { proyecto } = exigirDuenoDelProyecto(params.id);
    const logro = logroDe(proyecto, params.logroId);
    proyecto.logros = proyecto.logros.filter((l) => l.id !== logro.id);
    return sinContenido();
  }),

  // --- Postulaciones ---

  // Solo el colectivo dueño. Las evalúa con las habilidades y la presentación de la persona (`postulante`).
  // Paginado como en origin/main (39b0251, X-02), con `?pagina=`, `?limite=` y `?orden=` (por defecto la última en
  // llegar primero). No filtra por estado ni por perfil: las pestañas por estado se arman recorriendo las páginas
  get('/proyectos/:id/postulaciones', ({ request, params }) => {
    const { proyecto } = exigirDuenoDelProyecto(params.id);
    const consulta = leerConsulta(request, esquemas.consultaPostulaciones);
    const postulaciones = ordenar(colaboracionesDe(proyecto.id), consulta.orden);
    return json(paginar(postulaciones.map(colaboracionParaElColectivoDTO), consulta));
  }),

  // D5: la anónima es opcional. D8: una sola pantalla de confirmación. La postulación nace PENDIENTE
  post('/proyectos/:id/postulaciones', async ({ request, params }) => {
    const usuario = exigirRol(Rol.COLABORADORA);
    const proyectoId = idDe(params.id);
    const datos = validar(esquemas.postularse, await leerJson(request));
    // Las referencias, en el orden de `postular` del backend (colaboracion.service.js): proyecto, colaboradora y
    // perfil. Si alguna no existe es un 422 REFERENCIA_INEXISTENTE, no un 404
    const proyecto = buscarReferencia(db.proyectos, proyectoId, 'el proyecto');
    const colaboradora = buscarReferencia(
      db.colaboradoras,
      usuario.colaboradoraId,
      'la colaboradora'
    );
    const perfil = proyecto.perfiles.find((p) => p.id === datos.perfilId);
    if (!perfil) {
      fallar(
        'REFERENCIA_INEXISTENTE',
        `No existe el perfil con el id ${datos.perfilId} en el proyecto ${proyecto.id}`
      );
    }

    // Después, en el orden del backend: finalizado, búsqueda cerrada, habilidad incompatible, y recién entonces
    // rechazada, dada de baja o en curso (una persona rechazada que además no tiene la habilidad recibe
    // HABILIDAD_INCOMPATIBLE)
    noFinalizado(proyecto);
    if (!aceptaPostulaciones(proyecto)) fallar('BUSQUEDA_CERRADA');
    // El proyecto busca, pero este perfil no: su búsqueda está cerrada o venció
    if (!perfilAceptaPostulaciones(proyecto, perfil)) fallar('BUSQUEDA_CERRADA');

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
    const { proyecto } = exigirDuenoDelProyecto(params.id);
    const postulacionId = idDe(params.postulacionId, 'postulacionId');
    const cambio = validar(esquemas.resolverDelColectivo, await leerJson(request));
    const colaboracion = colaboracionesDe(proyecto.id).find((c) => c.id === postulacionId);
    if (!colaboracion) {
      fallar(
        'NO_ENCONTRADO',
        `No existe la postulación ${postulacionId} en el proyecto ${proyecto.id}`
      );
    }

    const { PENDIENTE, ACEPTADA, RECHAZADA, FINALIZADA } = EstadoColaboracion;
    // Aceptar y rechazar revisan primero el proyecto (`cargarPendienteDeProyectoVigente`); dar de baja revisa
    // primero el estado de la postulación (`darDeBaja`) y recién después el proyecto (`desanotar`)
    const esBaja = cambio.estado === FINALIZADA;
    if (!esBaja) noFinalizado(proyecto);
    const desde = esBaja ? ACEPTADA : PENDIENTE;
    if (colaboracion.estado !== desde) {
      const accion = {
        [ACEPTADA]: 'aceptar',
        [RECHAZADA]: 'rechazar',
        [FINALIZADA]: 'dar de baja',
      }[cambio.estado];
      fallar(
        'ESTADO_COLABORACION_INVALIDO',
        `No se puede ${accion} una colaboración en estado ${colaboracion.estado}`
      );
    }
    if (esBaja) noFinalizado(proyecto);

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
