import { useEffect, useId, useRef } from 'react';
import styles from './Banner.module.css';

// Íconos provisorios hasta que exista Icon (D21): acompañan al título, que ya dice el estado en palabras.
const ICONOS = {
  error: (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  ),
  aviso: (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M12 5v9M12 18.5v.5" />
    </svg>
  ),
};

const ROLES = { alerta: 'alert', estado: 'status', ninguno: undefined };

/**
 * Aviso que afecta a toda la pantalla (red caída, error del servidor, sesión vencida, un conflicto que impide seguir).
 * Dice qué pasó (título), qué hacer (children) y, si corresponde, ofrece «Reintentar». Para el error de un campo se
 * usa el error junto al campo; para confirmar algo que salió bien, Toast.
 *
 * Variantes (las de la maqueta): `error` y `aviso`. El color no es la única señal: el título dice el estado en
 * palabras y lleva un ícono.
 *
 * Cuándo anunciar (`anuncio`):
 * - `alerta` (role="alert", por defecto en `error`): el banner APARECE por un error nuevo, por ejemplo al fallar un
 *   envío o una carga. Montalo recién cuando pasa el error: si ya estaba en la página al cargar, no se anuncia.
 * - `estado` (role="status", por defecto en `aviso`): información que no interrumpe, como «Tu sesión venció» al llegar
 *   al ingreso.
 * - `ninguno`: el banner está desde el principio o recibe el foco al aparecer (`enfocar`); así se lee una sola vez.
 *
 * @param {object} props
 * @param {'error' | 'aviso'} [props.tipo] Por defecto, `error`.
 * @param {string} props.titulo Qué pasó: «No pudimos cargar el proyecto». Es el nombre accesible del banner.
 * @param {import('react').ReactNode} [props.children] Qué hacer: «Revisá tu conexión y probá de nuevo».
 * @param {() => void} [props.onReintentar] Si está, aparece el botón de reintentar.
 * @param {string} [props.textoReintentar] Texto de ese botón. Por defecto, «Reintentar».
 * @param {boolean} [props.reintentando] Mientras se reintenta: el botón dice `textoReintentando` y no responde.
 * @param {string} [props.textoReintentando] Por defecto, «Reintentando…».
 * @param {import('react').ReactNode} [props.acciones] Otras salidas, en general enlaces: «Revisar en Mi actividad».
 * @param {'alerta' | 'estado' | 'ninguno'} [props.anuncio] Ver arriba.
 * @param {boolean} [props.enfocar] Toma el foco al montarse (tabindex="-1"). Usalo con `anuncio="ninguno"`.
 * @param {import('react').ReactNode} [props.icono] Reemplaza al ícono de la variante; `null` lo saca.
 */
export default function Banner({
  tipo = 'error',
  titulo,
  children,
  onReintentar,
  textoReintentar = 'Reintentar',
  reintentando = false,
  textoReintentando = 'Reintentando…',
  acciones,
  anuncio = tipo === 'error' ? 'alerta' : 'estado',
  enfocar = false,
  icono = ICONOS[tipo],
}) {
  const tituloId = useId();
  const raizRef = useRef(null);

  useEffect(() => {
    if (enfocar) raizRef.current?.focus();
  }, [enfocar]);

  const hayBotones = Boolean(onReintentar || acciones);

  return (
    <div
      ref={raizRef}
      className={`${styles.banner} ${styles[tipo]}`}
      role={ROLES[anuncio]}
      aria-labelledby={tituloId}
      tabIndex={enfocar ? -1 : undefined}
    >
      <p className={styles.titulo} id={tituloId}>
        {icono && <span className={styles.icono}>{icono}</span>}
        <span>{titulo}</span>
      </p>
      {children && <div className={styles.cuerpo}>{children}</div>}
      {hayBotones && (
        <div className={styles.botones}>
          {onReintentar && (
            <button
              type="button"
              className={styles.boton}
              aria-disabled={reintentando || undefined}
              aria-busy={reintentando || undefined}
              onClick={() => {
                if (!reintentando) onReintentar();
              }}
            >
              {reintentando ? textoReintentando : textoReintentar}
            </button>
          )}
          {acciones}
        </div>
      )}
    </div>
  );
}
