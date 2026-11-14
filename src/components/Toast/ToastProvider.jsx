import { useCallback, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Toast from './Toast.jsx';
import { ContextoToast, DURACION_AVISO_MS } from './contexto.js';
import styles from './Toast.module.css';

/**
 * Proveedor de avisos breves. Va una sola vez, arriba de las pantallas (por ejemplo, alrededor de las rutas), y
 * habilita `useToast()` en todo lo que tenga adentro.
 *
 * Monta SIEMPRE, al final del body, la región viva (role="status", aria-live="polite"), aunque esté vacía: los
 * lectores de pantalla solo anuncian los cambios de una región que ya existía. Hay un aviso a la vez; uno nuevo
 * reemplaza al anterior (como en la maqueta).
 *
 * @param {object} props
 * @param {import('react').ReactNode} props.children
 * @param {boolean} [props.sobreBarraInferior] Hay barra inferior fija en el celular (decisión 22): el aviso se apoya
 *   arriba de ella (--nav-inferior-alto + área segura). Desde 48em la barra no está y vuelve al pie.
 */
export default function ToastProvider({ children, sobreBarraInferior = false }) {
  const [aviso, setAviso] = useState(null);
  const contadorRef = useRef(0);

  const mostrar = useCallback((texto, { duracion = DURACION_AVISO_MS } = {}) => {
    contadorRef.current += 1;
    const id = contadorRef.current;
    setAviso({ id, texto, duracion });
    return id;
  }, []);

  /** Sin id cierra el aviso que esté a la vista; con id, solo si sigue siendo ese. */
  const cerrar = useCallback((id) => {
    setAviso((actual) => (actual && (id === undefined || actual.id === id) ? null : actual));
  }, []);

  const valor = useMemo(() => ({ mostrar, cerrar }), [mostrar, cerrar]);

  return (
    <ContextoToast.Provider value={valor}>
      {children}
      {createPortal(
        <div
          role="status"
          aria-live="polite"
          className={`${styles.zona} ${sobreBarraInferior ? styles.sobreBarra : ''}`}
        >
          {aviso && (
            <Toast
              key={aviso.id}
              texto={aviso.texto}
              duracion={aviso.duracion}
              onCerrar={() => cerrar(aviso.id)}
            />
          )}
        </div>,
        document.body
      )}
    </ContextoToast.Provider>
  );
}
