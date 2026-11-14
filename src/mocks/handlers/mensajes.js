import { EstadoDeEnvio, Rol } from '../dominio.js';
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
  paginar,
  patch,
  post,
  validar,
} from '../respuestas.js';
import { mensajeDTO } from '../serializadores.js';
import { exigirColaboradora, exigirRol } from '../sesion.js';

/** Bandeja de mensajes internos: la lee la colaboradora y los envía el colectivo. */

export const handlersDeMensajes = [
  // Solo la propia colaboradora, del más nuevo al más viejo. ?leido=true|false filtra.
  // X-02: hoy devuelve la bandeja completa; con el contrato final es un listado paginado
  get('/colaboradoras/:id/mensajes', ({ request, params }) => {
    exigirColaboradora(params.id);
    buscarPorId(db.colaboradoras, idDe(params.id), 'la colaboradora');
    const consulta = leerConsulta(request, esquemas.consultaMensajes);
    const suyos = db.mensajes
      .filter((m) => m.colaboradoraId === params.id)
      .filter((m) => consulta.leido === undefined || m.leido === consulta.leido)
      .sort((a, b) => b.fecha.localeCompare(a.fecha));
    return json(paginar(suyos.map(mensajeDTO), consulta));
  }),

  // Solo un colectivo, que tiene que ser el dueño del proyecto indicado. El remitente es el usuario con sesión
  post('/colaboradoras/:id/mensajes', async ({ request, params }) => {
    const usuario = exigirRol(Rol.COLECTIVO);
    const colaboradora = buscarPorId(db.colaboradoras, idDe(params.id), 'la colaboradora');
    const datos = validar(esquemas.enviarMensaje, await leerJson(request));
    const proyecto = buscarPorId(db.proyectos, datos.proyectoId, 'el proyecto');
    if (proyecto.colectivoId !== usuario.colectivoId) fallar('SIN_PERMISO');
    if (datos.perfilId && !proyecto.perfiles.some((p) => p.id === datos.perfilId)) {
      fallar('REFERENCIA_INEXISTENTE', 'El perfil indicado no pertenece al proyecto');
    }
    if (!colaboradora.aceptaMensajesInternos) fallar('MENSAJERIA_NO_ACEPTADA');

    const fecha = new Date().toISOString();
    // Si aceptó notificaciones externas, el mensaje también se replica por su medio preferido
    const replica = colaboradora.aceptaNotificacionesExternas && colaboradora.medioPreferido;
    const mensaje = {
      id: nuevoId(),
      colaboradoraId: colaboradora.id,
      colectivoId: proyecto.colectivoId,
      proyectoId: proyecto.id,
      perfilId: datos.perfilId ?? null,
      enviadoPorId: usuario.id,
      contenido: datos.contenido,
      fecha,
      leido: false,
      intentos: replica ? [{ medio: replica, estado: EstadoDeEnvio.ENVIADO, fecha }] : [],
    };
    db.mensajes.push(mensaje);
    return json(mensajeDTO(mensaje), 201);
  }),

  // D29: al abrir se marca leído y se puede volver a marcar como no leído (N-207 es el backend nuevo)
  patch('/colaboradoras/:id/mensajes/:mensajeId', async ({ request, params }) => {
    exigirColaboradora(params.id);
    buscarPorId(db.colaboradoras, idDe(params.id), 'la colaboradora');
    const mensajeId = idDe(params.mensajeId, 'mensajeId');
    const { leido } = validar(esquemas.marcarLeido, await leerJson(request));
    const mensaje = db.mensajes.find((m) => m.id === mensajeId && m.colaboradoraId === params.id);
    if (!mensaje) fallar('NO_ENCONTRADO', `No existe el mensaje ${mensajeId} en tu bandeja`);
    mensaje.leido = leido;
    return json(mensajeDTO(mensaje));
  }),
];
