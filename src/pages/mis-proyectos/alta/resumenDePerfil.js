import { cantidadDe } from '../../../lib/formato.js';

/** Lo que dice el cupo escrito: «Cupo: 3 lugares», o «Sin límite de lugares» si está vacío. */
export const textoDelCupo = (cupo) =>
  String(cupo ?? '').trim() === ''
    ? 'Sin límite de lugares'
    : `Cupo: ${cantidadDe(Number(cupo), 'lugar')}`;

/** Los títulos de las habilidades de esos ids, en el orden del catálogo; sin catálogo, ninguno. */
export const titulosDeHabilidades = (catalogo, ids) =>
  (catalogo ?? []).filter((habilidad) => ids.includes(habilidad.id)).map((h) => h.titulo);
