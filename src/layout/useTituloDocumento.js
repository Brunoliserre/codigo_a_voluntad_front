import { useEffect } from 'react';

export const NOMBRE_DEL_SITIO = 'Código a Voluntad';

/**
 * Pone el título de la pestaña de cada página: «Mis postulaciones · Código a Voluntad». Lo lee el lector de
 * pantalla al cambiar de página y es lo que queda en el historial del navegador.
 *
 *   useTituloDocumento('Explorar proyectos');
 *
 * @param {string} [titulo] Sin título, queda solo el nombre del sitio.
 */
export default function useTituloDocumento(titulo) {
  useEffect(() => {
    document.title = titulo ? `${titulo} · ${NOMBRE_DEL_SITIO}` : NOMBRE_DEL_SITIO;
  }, [titulo]);
}
