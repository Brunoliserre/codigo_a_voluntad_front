import { db } from '../estado.js';
import { fallar, get, idDe, json } from '../respuestas.js';
import { colaboracionPublicaDTO, esParticipacion } from '../serializadores.js';

/**
 * Colaboraciones públicas: solo las participaciones (ACEPTADA y FINALIZADA). Las anónimas figuran con
 * `colaboradora: null`. No incluyen motivoBaja ni bajaPor. Responde un array sin paginar, como origin/dev (X-02
 * todavía no lo cambia para este listado).
 */

// En el orden de alta (el de la tabla), no por id: los ids nuevos son UUID al azar
const participaciones = () => db.colaboraciones.filter(esParticipacion);

export const handlersDeColaboraciones = [
  get('/colaboraciones', () => json(participaciones().map(colaboracionPublicaDTO))),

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
