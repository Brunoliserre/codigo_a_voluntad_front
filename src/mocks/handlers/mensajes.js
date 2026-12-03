import { EstadoDeEnvio, EstadoProyecto, Rol } from '../dominio.js';
import { db, nuevoId } from '../estado.js';
import * as esquemas from '../esquemas.js';
import {
  buscarPorId,
  buscarReferencia,
  fallar,
  get,
  idDe,
  json,
  leerConsulta,
  leerJson,
  ordenarPorFecha,
  paginar,
  patch,
  post,
  validar,
} from '../respuestas.js';
import { mensajeDTO, noLeidosDTO } from '../serializadores.js';
import { exigirColaboradora, exigirRol } from '../sesion.js';

/** Bandeja de mensajes internos: la lee la colaboradora y los envía el colectivo. */

export const handlersDeMensajes = [
  // Solo la propia colaboradora, paginado como en origin/main (39b0251, X-02), con `?pagina=`, `?limite=` y
  // `?orden=` (por defecto el más nuevo primero, por fecha). ?leido=true|false filtra y el `total` ya sale filtrado
  get('/colaboradoras/:id/mensajes', ({ request, params }) => {
    exigirColaboradora(params.id);
    buscarPorId(db.colaboradoras, idDe(params.id), 'la colaboradora');
    const consulta = leerConsulta(request, esquemas.consultaMensajes);
    const suyos = db.mensajes
      .filter((m) => m.colaboradoraId === params.id)
      .filter((m) => consulta.leido === undefined || m.leido === consulta.leido);
    return json(paginar(ordenarPorFecha(suyos, consulta.orden).map(mensajeDTO), consulta));
  }),

  // X-11 (backend feat/contador-no-leidos 340741c): `{ total }` de no leídos, sin traer los mensajes. Mismo orden
  // que el backend: sesión de la colaboradora misma (401/403), ningún parámetro de query (400) y que la colaboradora
  // exista (404). En el backend la ruta va antes de /:mensajeId; acá no hace falta porque el PATCH es otro método.
  get('/colaboradoras/:id/mensajes/no-leidos', ({ request, params }) => {
    exigirColaboradora(params.id);
    leerConsulta(request, esquemas.consultaNoLeidos);
    buscarPorId(db.colaboradoras, idDe(params.id), 'la colaboradora');
    return json(noLeidosDTO(db.mensajes, params.id));
  }),

  // Solo un colectivo, que tiene que ser el dueño del proyecto indicado. El remitente es el usuario con sesión.
  // Las validaciones van en el orden del backend (mensaje-interno.service.js): colaboradora (404), proyecto (422),
  // dueño (403), perfil (422), proyecto finalizado (409), mensajería no aceptada (422) y sin medios de contacto (422)
  post('/colaboradoras/:id/mensajes', async ({ request, params }) => {
    const usuario = exigirRol(Rol.COLECTIVO);
    const colaboradoraId = idDe(params.id);
    const datos = validar(esquemas.enviarMensaje, await leerJson(request));
    const colaboradora = buscarPorId(db.colaboradoras, colaboradoraId, 'la colaboradora');
    const proyecto = buscarReferencia(db.proyectos, datos.proyectoId, 'el proyecto');
    if (proyecto.colectivoId !== usuario.colectivoId) fallar('SIN_PERMISO');
    if (datos.perfilId && !proyecto.perfiles.some((p) => p.id === datos.perfilId)) {
      fallar('REFERENCIA_INEXISTENTE', 'El perfil indicado no pertenece al proyecto');
    }
    if (proyecto.estado === EstadoProyecto.FINALIZADO) fallar('PROYECTO_FINALIZADO');
    if (!colaboradora.aceptaMensajesInternos) fallar('MENSAJERIA_NO_ACEPTADA');
    if (colaboradora.aceptaNotificacionesExternas && colaboradora.mediosDeContacto.length === 0) {
      fallar('SIN_MEDIOS_DE_CONTACTO');
    }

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

  // D29: al abrir se marca leído y se puede volver a marcar como no leído (N-207, backend feat/mensaje-no-leido
  // 6becac4). Repetir el mismo valor responde 200; uno ajeno o inexistente, el mismo 404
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
