import styles from './Skeleton.module.css';
import useRetraso, { RETRASO_ESQUELETO_MS } from './useRetraso.js';

/**
 * Esqueleto de carga (LoadingState). Envuelve la región que se está cargando: mientras `cargando` es `true`
 * la región lleva `aria-busy="true"` y muestra el esqueleto; cuando pasa a `false` muestra `children`.
 *
 * El esqueleto aparece solo si la espera pasa de 300 ms (`retraso`): con una respuesta rápida no hay parpadeo.
 * Mientras tanto la región ya está ocupada para los lectores de pantalla. Al aparecer, una región `role="status"`
 * anuncia `etiqueta` («Cargando proyectos…»). Esa región va FUERA de la que lleva `aria-busy` (son hermanas dentro
 * de un contenedor): los lectores pueden posponer el anuncio de todo lo que está adentro de una región ocupada. Las formas son decorativas y quedan ocultas a los lectores.
 * El brillo dura menos de 5 s y no se muestra con «reducir movimiento».
 *
 * Props:
 * - `cargando`: `true` mientras se espera (por ejemplo `isPending` de la consulta). Por defecto `true`.
 * - `etiqueta`: texto para lectores de pantalla, qué se está cargando. Ej.: «Cargando proyectos…». Es obligatorio
 *   en la práctica: sin él se anuncia solo «Cargando…».
 * - `detalle`: texto visible debajo de la etiqueta, para esperas largas (por ejemplo «el servidor gratuito arranca
 *   en frío»). Si se pasa, la etiqueta también se ve, en un aviso sobre el esqueleto. Opcional.
 * - `forma`: `'lista'` (varias tarjetas, por defecto), `'tarjeta'` (una) o `'lineas'` (líneas de texto).
 * - `cantidad`: cuántas tarjetas (`'lista'`, 4 por defecto) o líneas (`'lineas'`, 3 por defecto).
 * - `retraso`: milisegundos antes de mostrar el esqueleto. Por defecto 300.
 * - `children`: lo que se muestra cuando `cargando` es `false`.
 *
 * @example
 * <Skeleton cargando={isPending} etiqueta="Cargando proyectos…" forma="lista" cantidad={4}>
 *   <ProjectList proyectos={data} />
 * </Skeleton>
 */
export default function Skeleton({
  cargando = true,
  etiqueta = 'Cargando…',
  detalle,
  forma = 'lista',
  cantidad,
  retraso = RETRASO_ESQUELETO_MS,
  children,
}) {
  const visible = useRetraso(cargando, retraso);
  const Forma = FORMAS[forma] ?? FORMAS.lista;

  return (
    <div className={styles.envoltorio}>
      {cargando && (
        <div role="status" className={visible && detalle ? styles.aviso : 'visually-hidden'}>
          {visible && (
            <p className={styles.textoAviso}>
              <strong>{etiqueta}</strong>
              {detalle}
            </p>
          )}
        </div>
      )}
      <div className={styles.region} aria-busy={cargando ? 'true' : 'false'}>
        {cargando ? visible && <Forma cantidad={cantidad} /> : children}
      </div>
    </div>
  );
}

function Bloques() {
  return (
    <>
      <span className={styles.bloque} />
      <span className={styles.bloque} />
      <span className={styles.bloque} />
      <span className={styles.bloque} />
    </>
  );
}

function Tarjeta() {
  return (
    <div className={styles.tarjeta} aria-hidden="true">
      <Bloques />
    </div>
  );
}

function Lista({ cantidad = 4 }) {
  return (
    <ul className={styles.lista} aria-hidden="true">
      {Array.from({ length: cantidad }, (_, i) => (
        <li key={i} className={styles.tarjeta}>
          <Bloques />
        </li>
      ))}
    </ul>
  );
}

function Lineas({ cantidad = 3 }) {
  return (
    <div className={styles.lineas} aria-hidden="true">
      {Array.from({ length: cantidad }, (_, i) => (
        <span key={i} className={styles.bloque} />
      ))}
    </div>
  );
}

const FORMAS = { lista: Lista, tarjeta: Tarjeta, lineas: Lineas };
