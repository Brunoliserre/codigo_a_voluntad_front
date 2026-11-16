import { textoCupo } from '../CupoChip/cupoTexto.js';
import styles from './CupoPerfil.module.css';

/**
 * Cupo de un perfil como barra de segmentos: un segmento por lugar, con el valor en texto («1 de 2 lugares
 * ocupados · 1 libre»). Decisión 25 (N-004): los lugares son discretos y se cuentan de un vistazo; el avance de un
 * proyecto es otro componente (AvanceProyecto). Nunca hay barra sin texto (U3).
 *
 * Ocupado y libre se distinguen por la forma, no solo por el color: segmento relleno contra segmento de contorno.
 * Para un lector de pantalla es una sola cosa: lee el texto y los segmentos quedan ocultos (aria-hidden).
 *
 * Props:
 * - `ocupados` (número): lugares ya tomados. Se acota entre 0 y `lugares`.
 * - `lugares` (número): lugares que tiene el perfil (el cupo). Cada uno es un segmento; los segmentos se achican
 *   para entrar en el ancho (con 12 lugares entran bien a 320 px).
 * - `recibePostulaciones` (boolean, por defecto true): con false (el proyecto o el perfil no recibe postulaciones)
 *   el texto queda en «1 de 2 lugares ocupados», sin «· 1 libre» ni «· cupo completo»: un lugar libre no se lee
 *   como abierto y el estado y el motivo los dice la tarjeta. Los segmentos no cambian.
 * - El resto de las props (`id`, `data-*`, `className`) se pasan al contenedor.
 */
export default function CupoPerfil({
  ocupados,
  lugares,
  recibePostulaciones = true,
  className,
  ...resto
}) {
  const cupo = textoCupo(ocupados, lugares, { recibePostulaciones });
  const clases = [styles.medidor, className].filter(Boolean).join(' ');
  return (
    <div {...resto} className={clases}>
      <p className={styles.texto}>
        <b>{cupo.principal}</b>
        {cupo.resto ? ` · ${cupo.resto}` : null}
      </p>
      {cupo.lugares > 0 ? (
        <div className={styles.segmentos} aria-hidden="true">
          {Array.from({ length: cupo.lugares }, (_, i) => (
            <span
              key={i}
              className={
                i < cupo.ocupados ? `${styles.segmento} ${styles.ocupado}` : styles.segmento
              }
              data-ocupado={i < cupo.ocupados ? 'true' : 'false'}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
