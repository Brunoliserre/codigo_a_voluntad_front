// Texto del cupo de un perfil, compartido por CupoChip y CupoPerfil para que digan lo mismo en toda la app.
import { textoCupo as textoCupoDeFormato } from '../../lib/formato.js';

function entero(valor) {
  const numero = Math.floor(Number(valor));
  return Number.isFinite(numero) && numero > 0 ? numero : 0;
}

/**
 * Normaliza un cupo (`ocupados` no pasa de `lugares` ni baja de 0) y arma sus textos.
 * - principal: «2 de 3 lugares ocupados» (singular con 1 lugar: «1 de 1 lugar ocupado»).
 * - resto: «1 libre», «2 libres» o «cupo completo»; null si el perfil no tiene lugares.
 * - Sin límite (`lugares` null o ausente: cupo null en el backend): principal «2 lugares ocupados, sin límite»
 *   (singular: «1 lugar ocupado, sin límite»), `sinLimite` true, `lugares` null, nunca lleno y sin resto.
 * - `recibePostulaciones: false` (proyecto finalizado, cancelado o pausado, búsqueda cerrada o un perfil que no
 *   recibe postulaciones): sin resto. «N libres» se leería como un lugar abierto y «cupo completo» ya lo dicen el
 *   estado y el motivo; queda solo «N de M lugares ocupados». `lleno` y `libres` siguen siendo los reales.
 */
export function textoCupo(ocupadosCrudos, lugaresCrudos, { recibePostulaciones = true } = {}) {
  if (lugaresCrudos === null || lugaresCrudos === undefined) {
    const ocupados = entero(ocupadosCrudos);
    return {
      lugares: null,
      ocupados,
      libres: null,
      lleno: false,
      sinLimite: true,
      principal: textoCupoDeFormato(ocupados, null),
      resto: null,
    };
  }
  const lugares = entero(lugaresCrudos);
  const ocupados = Math.min(entero(ocupadosCrudos), lugares);
  const libres = lugares - ocupados;
  const lleno = lugares > 0 && libres === 0;
  let resto = null;
  if (recibePostulaciones && lleno) resto = 'cupo completo';
  else if (recibePostulaciones && lugares > 0)
    resto = `${libres} ${libres === 1 ? 'libre' : 'libres'}`;
  return {
    lugares,
    ocupados,
    libres,
    lleno,
    sinLimite: false,
    principal: `${ocupados} de ${lugares} ${lugares === 1 ? 'lugar ocupado' : 'lugares ocupados'}`,
    resto,
  };
}
