import { db } from '../estado.js';
import { fallar, get, idDe, json } from '../respuestas.js';
import { colaboracionPublicaDTO, esParticipacion, porFechaDeInicio } from '../serializadores.js';

/**
 * Colaboraciones públicas: solo las participaciones (ACEPTADA y FINALIZADA). Las anónimas figuran con
 * `colaboradora: null`. No incluyen motivoBaja ni bajaPor. Responde un array sin paginar, por fecha de inicio
 * ascendente, como origin/main (39b0251): X-02 no paginó este listado.
 */

const participaciones = () => porFechaDeInicio(db.colaboraciones.filter(esParticipacion));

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
