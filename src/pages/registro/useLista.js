import { useCallback, useEffect, useState } from 'react';
import { api } from '../../api/cliente.js';

/**
 * Pide una lista a la API (GET) y devuelve `{ datos, cargando, error, reintentar }`, el `{ data, loading, error }`
 * de la Clase 10. Con `ruta` null no pide nada (por ejemplo, las localidades hasta elegir provincia).
 * `error` es el ErrorDeApi del cliente (con `status`, `codigo` y `frase`).
 *
 * El resultado se guarda con la clave del pedido (ruta e intento): mientras la clave no coincide con la actual, se
 * está cargando. Así un cambio de ruta no muestra la lista anterior.
 *
 * @param {string | null} ruta Ruta bajo /api, por ejemplo '/habilidades'.
 */
export default function useLista(ruta) {
  const [intento, setIntento] = useState(0);
  const [resultado, setResultado] = useState({ clave: null, datos: [], error: null });
  const clave = ruta ? `${ruta}#${intento}` : null;

  useEffect(() => {
    if (!clave) return undefined;
    let vigente = true;
    api
      .get(ruta)
      .then(({ data }) => vigente && setResultado({ clave, datos: data, error: null }))
      .catch((error) => vigente && setResultado({ clave, datos: [], error }));
    return () => {
      vigente = false;
    };
  }, [clave, ruta]);

  const reintentar = useCallback(() => setIntento((n) => n + 1), []);

  if (!clave) return { datos: [], cargando: false, error: null, reintentar };
  const listo = resultado.clave === clave;
  return {
    datos: listo ? resultado.datos : [],
    cargando: !listo,
    error: listo ? resultado.error : null,
    reintentar,
  };
}
