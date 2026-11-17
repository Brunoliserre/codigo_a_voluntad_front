import { handlersDeAuth } from './auth.js';
import { handlersDeColaboraciones } from './colaboraciones.js';
import { handlersDeColaboradoras } from './colaboradoras.js';
import { handlersDeColectivos } from './colectivos.js';
import { handlersDeMensajes } from './mensajes.js';
import { handlersDeProyectos } from './proyectos.js';
import { handlersDeSistema } from './sistema.js';

/**
 * Handlers de base: todos los endpoints de src/routes/ del backend (origin/main 39b0251), con el contrato final. Los usan
 * `server` (Vitest) y `worker` (/catalogo). Una ruta de la API que no esté acá no tiene handler: en Vitest la
 * petición falla (`onUnhandledRequest: 'error'`) y en /catalogo pasa a la red.
 *
 *   /api/healthcheck, /api/cifras, /api/habilidades, /api/provincias -> sistema.js
 *   /api/auth/*                                                   -> auth.js
 *   /api/colectivos[/:id[/proyectos]]                             -> colectivos.js
 *   /api/colaboradoras[/:id[/contacto|/postulaciones]]            -> colaboradoras.js
 *   /api/colaboradoras/:id/mensajes[/:mensajeId]                  -> mensajes.js
 *   /api/proyectos[/:id[/perfiles|/logros|/postulaciones]]        -> proyectos.js
 *   /api/colaboraciones[/:id]                                     -> colaboraciones.js
 *
 * No se simula el 405 de los métodos no permitidos de cada ruta.
 */
export const handlers = [
  ...handlersDeSistema,
  ...handlersDeAuth,
  ...handlersDeColectivos,
  ...handlersDeColaboradoras,
  ...handlersDeMensajes,
  ...handlersDeProyectos,
  ...handlersDeColaboraciones,
];
