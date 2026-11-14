import { db } from '../estado.js';
import * as esquemas from '../esquemas.js';
import { fallar, get, idDe, json, leerConsulta, paginar } from '../respuestas.js';
import { colaboracionPublicaDTO, esParticipacion } from '../serializadores.js';

/**
 * Colaboraciones públicas: solo las participaciones (ACEPTADA y FINALIZADA). Las anónimas figuran con
 * `colaboradora: null`. No incluyen motivoBaja ni bajaPor. X-01 / X-02: con el contrato final es un listado
 * paginado (hoy el backend devuelve la lista completa).
 */

const participaciones = () =>
  db.colaboraciones.filter(esParticipacion).sort((a, b) => a.id.localeCompare(b.id));

export const handlersDeColaboraciones = [
  get('/colaboraciones', ({ request }) => {
    const consulta = leerConsulta(request, esquemas.consultaPaginada);
    return json(paginar(participaciones().map(colaboracionPublicaDTO), consulta));
  }),

  // Una postulación pendiente, rechazada o cancelada responde 404, igual que una inexistente, para no revelar que existe
  get('/colaboraciones/:id', ({ params }) => {
    const id = idDe(params.id);
    const colaboracion = participaciones().find((c) => c.id === id);
    if (!colaboracion) {
      fallar('NO_ENCONTRADO', `No existe la colaboración con el id ${id}`);
    }
    return json(colaboracionPublicaDTO(colaboracion));
  }),
];
