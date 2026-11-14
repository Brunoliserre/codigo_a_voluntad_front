import { textoCupo } from './cupoTexto.js';
import styles from './CupoChip.module.css';

/**
 * Cupo de un perfil en una línea, para tarjetas y listas: «2 de 3 lugares ocupados». El número va siempre en texto.
 * Con el cupo completo agrega «· cupo completo» y el chip pasa a contorno: no depende solo del color.
 * Para la barra de segmentos de la página del proyecto, ver CupoPerfil.
 *
 * Props:
 * - `ocupados` (número): lugares ya tomados. Se acota entre 0 y `lugares`.
 * - `lugares` (número): lugares que tiene el perfil (el cupo).
 * - `perfil` (string, opcional): nombre del perfil; se muestra antes del cupo («Back-end · 1 de 2 lugares ocupados»).
 *   Con varios chips juntos (una lista de perfiles) conviene pasarlo para que cada uno diga de cuál habla.
 * - El resto de las props (`id`, `data-*`, `className`) se pasan al <span>. Para una lista, envolverlo en <li>.
 */
export default function CupoChip({ ocupados, lugares, perfil, className, ...resto }) {
  const cupo = textoCupo(ocupados, lugares);
  const clases = [styles.chip, cupo.lleno ? styles.lleno : null, className]
    .filter(Boolean)
    .join(' ');
  return (
    <span {...resto} className={clases}>
      {perfil ? `${perfil} · ` : null}
      <b className={styles.cifra}>{cupo.principal}</b>
      {cupo.lleno ? ' · cupo completo' : null}
    </span>
  );
}
