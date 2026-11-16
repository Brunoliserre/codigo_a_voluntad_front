import { useId } from 'react';
import styles from './AvanceProyecto.module.css';

const formatoPorcentaje = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 1 });

function numero(valor) {
  const n = Number(valor);
  return Number.isFinite(n) ? n : 0;
}

/**
 * Avance de un proyecto: barra continua con rótulo visible y el valor en texto («Avance: 3 de 7 logros cumplidos ·
 * 43 %»). Decisión 25 (N-004): el avance es una barra continua; el cupo de un perfil es otro componente (CupoPerfil).
 * Nunca hay barra sin rótulo (U3). Se anuncia como barra de progreso con su rótulo y su valor en palabras.
 *
 * Props (dos formas de pasar el dato; si vienen las dos, manda `total`/`cumplidos`):
 * - `cumplidos` y `total` (números): logros cumplidos y logros totales. Muestra «N de M logros cumplidos · P %».
 *   Con `total` en 0 no hay nada que medir: se dice «Avance: todavía sin logros cargados.» y no se dibuja la barra.
 * - `porcentaje` (número de 0 a 100): cuando solo se conoce el porcentaje. Muestra «Avance: 40 %».
 * - `rotulo` (string, por defecto «Avance»): el rótulo visible de la barra.
 * - `grande` (boolean): la versión de la sección «Avance y logros» (barra más gruesa y texto más grande).
 * - El resto de las props (`id`, `data-*`, `className`) se pasan al contenedor.
 *
 * El porcentaje se escribe con formato argentino («42,5 %», con espacio sin corte antes del símbolo).
 */
export default function AvanceProyecto({
  cumplidos,
  total,
  porcentaje,
  rotulo = 'Avance',
  grande = false,
  className,
  ...resto
}) {
  const idRotulo = useId();
  const clases = [styles.medidor, grande ? styles.grande : null, className]
    .filter(Boolean)
    .join(' ');

  const conLogros = total !== undefined && total !== null;
  const totalLogros = conLogros ? Math.max(0, Math.floor(numero(total))) : 0;

  if (conLogros && totalLogros === 0) {
    return (
      <div {...resto} className={clases}>
        <p className={styles.texto}>
          <span>{rotulo}</span>: <b>todavía sin logros cargados.</b>
        </p>
      </div>
    );
  }

  let valor;
  let detalle;
  if (conLogros) {
    const logrosCumplidos = Math.min(Math.max(0, Math.floor(numero(cumplidos))), totalLogros);
    valor = Math.round((logrosCumplidos * 100) / totalLogros);
    detalle = `${logrosCumplidos} de ${totalLogros} ${totalLogros === 1 ? 'logro cumplido' : 'logros cumplidos'}`;
  } else {
    valor = Math.min(Math.max(numero(porcentaje), 0), 100);
  }
  const textoPorcentaje = `${formatoPorcentaje.format(valor)}\u00A0%`;
  const textoValor = detalle ? `${detalle} · ${textoPorcentaje}` : textoPorcentaje;
  const valorHablado = detalle ? `${detalle}, ${textoPorcentaje}` : textoPorcentaje;

  return (
    <div {...resto} className={clases}>
      <p className={styles.texto}>
        <span id={idRotulo}>{rotulo}</span>: <b>{textoValor}</b>
      </p>
      <div
        className={styles.pista}
        role="progressbar"
        aria-labelledby={idRotulo}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={valor}
        aria-valuetext={valorHablado}
      >
        <span className={styles.relleno} style={{ '--avance': `${valor}%` }} />
      </div>
    </div>
  );
}
