import { TipoPronombre, rotulo } from '../../lib/enums.js';

/**
 * Los pronombres de una persona en texto: «Ella», «Él / Elle». Con OTRO va lo que escribió (`otroPronombre`); si lo
 * dejó vacío, «Otro». Sin pronombres devuelve '' (la tarjeta y el perfil no dibujan nada).
 *
 * @param {{ pronombre: string, otroPronombre?: string | null }[] | null | undefined} pronombres
 */
export const textoPronombres = (pronombres) =>
  (pronombres ?? [])
    .map(({ pronombre, otroPronombre }) =>
      pronombre === TipoPronombre.OTRO && otroPronombre?.trim()
        ? otroPronombre.trim()
        : rotulo(TipoPronombre, pronombre)
    )
    .join(' / ');
