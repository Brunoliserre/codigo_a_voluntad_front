import styles from './StatusPill.module.css';

const TONOS = ['neutro', 'positivo', 'atencion', 'negativo', 'informativo'];

/**
 * Estado de algo (una postulación, un proyecto, un logro) en palabras. El color acompaña, nunca es la única señal.
 * Es texto, no un control: no tiene hover, sombra ni cursor de mano. Decisión 5: estado = píldora de contorno,
 * acción = botón lleno.
 *
 * Props:
 * - `texto` (string, obligatorio): lo que se lee, p. ej. «Pendiente». Siempre en palabras, sin códigos crudos.
 * - `tono` ('neutro' | 'positivo' | 'atencion' | 'negativo' | 'informativo', por defecto 'neutro'): el color.
 *   Referencia: positivo = aceptada, abierta, cumplido; atencion = pendiente; negativo = rechazada, error;
 *   neutro = cerrada, retirada; informativo (azul, decisión 42) = estados sin juicio, como proyecto o
 *   colaboración finalizados, o avisos como «2 sin leer».
 *   Un tono desconocido cae en 'neutro'.
 * - `icono` (nodo, opcional): una forma que refuerza el texto (p. ej. una tilde). Es decorativo: va oculto a lectores
 *   de pantalla, así que el texto tiene que decirlo todo.
 * - El resto de las props (`id`, `data-*`, `className`) se pasan al <span>.
 */
export default function StatusPill({ texto, tono = 'neutro', icono, className, ...resto }) {
  const tonoValido = TONOS.includes(tono) ? tono : 'neutro';
  const clases = [styles.pildora, styles[tonoValido], className].filter(Boolean).join(' ');
  return (
    <span {...resto} className={clases}>
      {icono ? (
        <span className={styles.icono} aria-hidden="true">
          {icono}
        </span>
      ) : null}
      {texto}
    </span>
  );
}
