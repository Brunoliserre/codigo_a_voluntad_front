import { EstadoColaboracion, EstadoProyecto, OrigenBaja, Rol } from '../dominio.js';
import { db, nuevoId } from '../estado.js';
import * as esquemas from '../esquemas.js';
import {
  buscarPorId,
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
  validar,
} from '../respuestas.js';
import { colaboracionDTO, colaboradoraDTO, contactoDTO, nombreVisible } from '../serializadores.js';
import { exigirColaboradora, exigirRol, exigirSesion } from '../sesion.js';
import { darDeBaja } from './proyectos.js';

/** Colaboradoras: listado y perfil públicos, edición, contacto restringido y postulaciones propias. */

/**
 * Reglas de consistencia del perfil sobre el estado resultante (el alta las valida el schema como 400 y la edición
 * el service como 422 con su código). Devuelve el código del primer problema, o null si está bien.
 */
function problemaDeConsistencia(c) {
  if (!c.nickname && !(c.nombre && c.apellido)) return 'SIN_IDENTIFICACION';
  if (c.aceptaNotificacionesExternas && !c.aceptaMensajesInternos) {
    return 'CONSENTIMIENTO_INCONSISTENTE';
  }
  if (c.aceptaNotificacionesExternas && c.mediosDeContacto.length === 0) {
    return 'SIN_MEDIOS_DE_CONTACTO';
  }
  if (c.medioPreferido && !c.mediosDeContacto.some((m) => m.tipo === c.medioPreferido)) {
    return 'MEDIO_PREFERIDO_NO_REGISTRADO';
  }
  return null;
}

const habilidadesInexistentes = (ids) =>
  ids.filter((id) => !db.habilidades.some((h) => h.id === id));

/**
 * Crea la colaboradora en las tablas. `modo`:
 *  - 'admin' (POST /colaboradoras): los habilidadIds que no existen se ignoran.
 *  - 'registro' (POST /auth/registro): una habilidad inexistente es un 422 (REFERENCIA_INEXISTENTE).
 */
export function crearColaboradoraEnLaBase(datos, modo = 'admin') {
  const problema = problemaDeConsistencia(datos);
  if (problema) {
    fallar('DATOS_INVALIDOS', ERRORES_DE_ALTA[problema], {
      errores: [{ campo: CAMPO_DEL_PROBLEMA[problema], mensaje: ERRORES_DE_ALTA[problema] }],
    });
  }
  const inexistentes = habilidadesInexistentes(datos.habilidadIds);
  if (modo === 'registro' && inexistentes.length > 0) fallar('REFERENCIA_INEXISTENTE');
  const colaboradora = {
    id: nuevoId(),
    nombre: datos.nombre ?? null,
    apellido: datos.apellido ?? null,
    nickname: datos.nickname ?? null,
    cuentaGithub: datos.cuentaGithub ?? null,
    cuentaGitlab: datos.cuentaGitlab ?? null,
    presentacion: datos.presentacion ?? null,
    aceptaMensajesInternos: datos.aceptaMensajesInternos,
    aceptaNotificacionesExternas: datos.aceptaNotificacionesExternas,
    medioPreferido: datos.medioPreferido ?? null,
    mediosDeContacto: datos.mediosDeContacto,
    pronombres: datos.pronombres.map((p) => ({ ...p, otroPronombre: p.otroPronombre ?? null })),
    habilidadIds: datos.habilidadIds.filter((id) => !inexistentes.includes(id)),
  };
  db.colaboradoras.push(colaboradora);
  return colaboradora;
}

const ERRORES_DE_ALTA = {
  SIN_IDENTIFICACION: 'Se requiere al menos un nickname o un nombre y apellido',
  CONSENTIMIENTO_INCONSISTENTE:
    'Para aceptar notificaciones externas hay que aceptar mensajes internos',
  SIN_MEDIOS_DE_CONTACTO:
    'Para aceptar notificaciones externas hay que registrar al menos un medio de contacto',
  MEDIO_PREFERIDO_NO_REGISTRADO: 'Debe ser un tipo de medio de contacto registrado',
};
const CAMPO_DEL_PROBLEMA = {
  SIN_IDENTIFICACION: 'nickname',
  CONSENTIMIENTO_INCONSISTENTE: 'aceptaNotificacionesExternas',
  SIN_MEDIOS_DE_CONTACTO: 'aceptaNotificacionesExternas',
  MEDIO_PREFERIDO_NO_REGISTRADO: 'medioPreferido',
};

const coincideTexto = (colaboradora, buscado) =>
  [
    colaboradora.nickname,
    colaboradora.nombre,
    colaboradora.apellido,
    colaboradora.presentacion,
    nombreVisible(colaboradora),
  ].some((campo) => normalizar(campo).includes(buscado));

const ordenadasPorId = (lista) => [...lista].sort((a, b) => a.id.localeCompare(b.id));

/** ¿El colectivo con sesión puede ver el contacto? Si tiene una postulación ACEPTADA en un proyecto no finalizado. */
const colectivoVeElContacto = (usuario, colaboradoraId) =>
  usuario.rol === Rol.COLECTIVO &&
  db.colaboraciones.some((c) => {
    if (c.colaboradoraId !== colaboradoraId || c.estado !== EstadoColaboracion.ACEPTADA)
      return false;
    const proyecto = db.proyectos.find((p) => p.id === c.proyectoId);
    return (
      proyecto.colectivoId === usuario.colectivoId && proyecto.estado !== EstadoProyecto.FINALIZADO
    );
  });

export const handlersDeColaboradoras = [
  get('/colaboradoras', ({ request }) => {
    const consulta = leerConsulta(request, esquemas.consultaColaboradoras);
    const buscado = consulta.q ? normalizar(consulta.q) : null;
    const coinciden = db.colaboradoras.filter((colaboradora) => {
      if (buscado && !coincideTexto(colaboradora, buscado)) return false;
      if (!consulta.habilidades) return true;
      // Las que tienen al menos una de las habilidades pedidas; un código inexistente no coincide con nada
      return colaboradora.habilidadIds.some((id) =>
        consulta.habilidades.includes(db.habilidades.find((h) => h.id === id)?.codigo)
      );
    });
    return json(paginar(ordenadasPorId(coinciden).map(colaboradoraDTO), consulta));
  }),

  post('/colaboradoras', async ({ request }) => {
    exigirRol(Rol.ADMIN);
    const datos = validar(esquemas.crearColaboradora, await leerJson(request));
    return json(colaboradoraDTO(crearColaboradoraEnLaBase(datos)), 201);
  }),

  get('/colaboradoras/:id', ({ params }) => {
    return json(colaboradoraDTO(buscarPorId(db.colaboradoras, idDe(params.id), 'la colaboradora')));
  }),

  patch('/colaboradoras/:id', async ({ request, params }) => {
    exigirColaboradora(params.id);
    const colaboradora = buscarPorId(db.colaboradoras, idDe(params.id), 'la colaboradora');
    const datos = validar(esquemas.actualizarColaboradora, await leerJson(request));
    if (datos.habilidadIds && habilidadesInexistentes(datos.habilidadIds).length > 0) {
      fallar(
        'DATOS_INVALIDOS',
        "Error en el campo 'habilidadIds': Hay habilidades que no existen",
        {
          errores: [{ campo: 'habilidadIds', mensaje: 'Hay habilidades que no existen' }],
        }
      );
    }
    // Solo se cambia lo enviado; los textos con null se borran y las listas se reemplazan enteras
    const resultado = { ...colaboradora, ...datos };
    const problema = problemaDeConsistencia(resultado);
    if (problema) fallar(problema); // 422 con su código
    Object.assign(colaboradora, resultado);
    return json(colaboradoraDTO(colaboradora));
  }),

  // El perfil es público y el contacto no: lo ve la propia colaboradora o el colectivo dueño de un proyecto en el
  // que ella tiene una postulación ACEPTADA, mientras el proyecto no esté finalizado. Una pendiente, una baja
  // (FINALIZADA), el fin del proyecto, otra colaboradora o un admin reciben 403
  get('/colaboradoras/:id/contacto', ({ params }) => {
    const usuario = exigirSesion();
    const colaboradora = buscarPorId(db.colaboradoras, idDe(params.id), 'la colaboradora');
    const esLaPropia = usuario.colaboradoraId === colaboradora.id;
    if (!esLaPropia && !colectivoVeElContacto(usuario, colaboradora.id)) fallar('SIN_PERMISO');
    return json(contactoDTO(colaboradora));
  }),

  // X-02: hoy devuelve la lista completa; con el contrato final es un listado paginado
  get('/colaboradoras/:id/postulaciones', ({ request, params }) => {
    exigirColaboradora(params.id);
    buscarPorId(db.colaboradoras, idDe(params.id), 'la colaboradora');
    const consulta = leerConsulta(request, esquemas.consultaPaginada);
    const propias = db.colaboraciones
      .filter((c) => c.colaboradoraId === params.id)
      .sort((a, b) => b.fechaPostulacion.localeCompare(a.fechaPostulacion));
    return json(paginar(propias.map(colaboracionDTO), consulta));
  }),

  // CANCELADA retira una postulación pendiente; FINALIZADA es la desanotación de una aceptada y alcanza a todo
  // el proyecto, con las mismas consecuencias que la baja del colectivo
  patch('/colaboradoras/:id/postulaciones/:postulacionId', async ({ request, params }) => {
    exigirColaboradora(params.id);
    buscarPorId(db.colaboradoras, idDe(params.id), 'la colaboradora');
    const postulacionId = idDe(params.postulacionId, 'postulacionId');
    const cambio = validar(esquemas.resolverPropia, await leerJson(request));
    const colaboracion = db.colaboraciones.find(
      (c) => c.id === postulacionId && c.colaboradoraId === params.id
    );
    if (!colaboracion)
      fallar('NO_ENCONTRADO', `No existe la postulación ${postulacionId} entre las tuyas`);
    const proyecto = db.proyectos.find((p) => p.id === colaboracion.proyectoId);
    if (proyecto.estado === EstadoProyecto.FINALIZADO) fallar('PROYECTO_FINALIZADO');

    if (cambio.estado === EstadoColaboracion.CANCELADA) {
      if (colaboracion.estado !== EstadoColaboracion.PENDIENTE) {
        fallar(
          'ESTADO_COLABORACION_INVALIDO',
          `No se puede cancelar una colaboración en estado ${colaboracion.estado}`
        );
      }
      colaboracion.estado = EstadoColaboracion.CANCELADA;
      colaboracion.fechaFin = new Date().toISOString();
    } else {
      if (colaboracion.estado !== EstadoColaboracion.ACEPTADA) {
        fallar(
          'ESTADO_COLABORACION_INVALIDO',
          `No se puede finalizar una colaboración en estado ${colaboracion.estado}`
        );
      }
      darDeBaja(colaboracion, OrigenBaja.COLABORADORA, cambio.motivo);
    }
    return json(colaboracionDTO(colaboracion));
  }),
];
