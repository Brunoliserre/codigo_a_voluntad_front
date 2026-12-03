import { EstadoDeEnvio, TipoMedioDeContacto } from '../dominio.js';
import { ID } from './ids.js';

/**
 * Mensajes internos, leídos y sin leer. Se guardan solo con los ids (como el modelo del backend): el
 * colectivo, el proyecto y el perfil embebidos salen al responder (X-04, ver ../serializadores.js).
 * `intentos` son los intentos de envío por un medio externo; solo el tipo de medio, nunca su valor.
 */

const mensaje = (id, colaboradoraId, colectivoId, proyectoId, perfilId, datos) => ({
  id,
  colaboradoraId,
  colectivoId,
  proyectoId,
  perfilId,
  enviadoPorId: null,
  leido: false,
  intentos: [],
  ...datos,
});

const M = ID.mensaje;
const U = ID.usuario;

export const mensajes = [
  mensaje(
    M.anaDeComedorSinLeer,
    ID.colaboradora.ana,
    ID.colectivo.comedor,
    ID.proyecto.turnos,
    ID.perfil.turnosFrontend,
    {
      enviadoPorId: U.colectivoComedor,
      contenido:
        'Hola Ana, vimos tu perfil y nos encantaría que nos ayudes con la interfaz de reservas.',
      fecha: '2026-11-10T14:30:00.000Z',
      intentos: [
        {
          medio: TipoMedioDeContacto.EMAIL,
          estado: EstadoDeEnvio.ENVIADO,
          fecha: '2026-11-10T14:30:05.000Z',
        },
      ],
    }
  ),
  mensaje(
    M.anaDeHuertaSinLeer,
    ID.colaboradora.ana,
    ID.colectivo.huerta,
    ID.proyecto.mapaHuertas,
    null,
    {
      enviadoPorId: U.colectivoHuerta,
      contenido: '¿Te sumás a charlar sobre el mapa de huertas? Tenemos una reunión el jueves.',
      fecha: '2026-11-12T09:15:00.000Z',
      intentos: [
        {
          medio: TipoMedioDeContacto.EMAIL,
          estado: EstadoDeEnvio.FALLIDO,
          fecha: '2026-11-12T09:15:05.000Z',
        },
        {
          medio: TipoMedioDeContacto.WHATSAPP,
          estado: EstadoDeEnvio.ENVIADO,
          fecha: '2026-11-12T09:15:40.000Z',
        },
      ],
    }
  ),
  mensaje(
    M.anaDeComedorLeido,
    ID.colaboradora.ana,
    ID.colectivo.comedor,
    ID.proyecto.turnos,
    null,
    {
      enviadoPorId: U.colectivoComedor,
      contenido: 'Gracias por postularte. Tu aceptación ya está confirmada, ¡bienvenida al equipo!',
      fecha: '2026-08-10T10:00:00.000Z',
      leido: true,
      intentos: [
        {
          medio: TipoMedioDeContacto.EMAIL,
          estado: EstadoDeEnvio.ENVIADO,
          fecha: '2026-08-10T10:00:04.000Z',
        },
      ],
    }
  ),
  mensaje(
    M.anaDeBibliotecasLeido,
    ID.colaboradora.ana,
    ID.colectivo.bibliotecas,
    ID.proyecto.catalogoBibliotecas,
    ID.perfil.bibliotecasBackend,
    {
      enviadoPorId: null,
      contenido: 'Buscamos a alguien con Node y bases de datos. Si te interesa, escribinos.',
      fecha: '2026-05-02T16:45:00.000Z',
      leido: true,
    }
  ),
  mensaje(
    M.luciaDeComedorSinLeer,
    ID.colaboradora.lucia,
    ID.colectivo.comedor,
    ID.proyecto.turnos,
    ID.perfil.turnosBackend,
    {
      enviadoPorId: U.colectivoComedor,
      contenido:
        'Hola Lucía, ¿podés contarnos cuántas horas por semana podrías dedicarle a la API?',
      fecha: '2026-11-13T11:00:00.000Z',
    }
  ),
  mensaje(
    M.luciaDeHuertaLeido,
    ID.colaboradora.lucia,
    ID.colectivo.huerta,
    ID.proyecto.mapaHuertas,
    ID.perfil.mapaDatos,
    {
      enviadoPorId: U.colectivoHuerta,
      contenido: 'Tu experiencia con datos nos sirve mucho para el relevamiento de huertas.',
      fecha: '2026-09-22T13:20:00.000Z',
      leido: true,
    }
  ),
];
