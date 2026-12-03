import { textoCupo } from './cupoTexto.js';
import styles from './CupoChip.module.css';

/**
 * Cupo de un perfil en una línea, para tarjetas y listas: «2 de 3 lugares ocupados». El número va siempre en texto.
 * Con el cupo completo agrega «· cupo completo» y el chip pasa a contorno: no depende solo del color.
 * Un perfil sin límite de lugares (cupo null en el backend) dice «2 lugares ocupados, sin límite» y nunca se llena.
 * Para la barra de segmentos de la página del proyecto, ver CupoPerfil.
 *
 * Props:
 * - `ocupados` (número): lugares ya tomados. Se acota entre 0 y `lugares`.
 * - `lugares` (número | null): lugares que tiene el perfil (el cupo). null (o sin pasar) es un perfil sin límite.
 * - `perfil` (string, opcional): nombre del perfil; se muestra antes del cupo («Back-end · 1 de 2 lugares ocupados»).
 *   Con varios chips juntos (una lista de perfiles) conviene pasarlo para que cada uno diga de cuál habla.
 * - `recibePostulaciones` (boolean, por defecto true): con false (el proyecto o el perfil no recibe postulaciones)
 *   dice solo «N de M lugares ocupados», sin «· cupo completo»: el estado y el motivo los dice la pantalla.
 * - El resto de las props (`id`, `data-*`, `className`) se pasan al <span>. Para una lista, envolverlo en <li>.
 */
export default function CupoChip({
  ocupados,
  lugares,
  perfil,
  recibePostulaciones = true,
  className,
  ...resto
}) {
  const cupo = textoCupo(ocupados, lugares, { recibePostulaciones });
  const clases = [styles.chip, cupo.lleno ? styles.lleno : null, className]
    .filter(Boolean)
    .join(' ');
  return (
    <span {...resto} className={clases}>
      {perfil ? `${perfil} · ` : null}
      <b className={styles.cifra}>{cupo.principal}</b>
      {cupo.resto === 'cupo completo' ? ' · cupo completo' : null}
    </span>
  );
}
