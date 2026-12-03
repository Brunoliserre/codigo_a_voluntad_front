import { useEffect, useState } from 'react';

/** Cuánto se espera antes de mostrar un esqueleto (lineamientos, sección 4: «espera de más de 300 ms»). */
export const RETRASO_ESQUELETO_MS = 300;

/**
 * Retrasa la aparición de un indicador de carga: devuelve `true` recién cuando `activo` lleva `ms` milisegundos
 * seguidos en `true`. Si la espera termina antes, nunca devuelve `true` y no hay parpadeo.
 *
 * Sirve para los casos en que no se quiere el componente Skeleton, sino un indicador propio:
 *
 *   const mostrarIndicador = useRetraso(estaCargando);
 *
 * @param {boolean} activo `true` mientras se espera.
 * @param {number} [ms] Retraso. Por defecto 300 ms.
 * @returns {boolean}
 */
export default function useRetraso(activo, ms = RETRASO_ESQUELETO_MS) {
  const [cumplido, setCumplido] = useState(false);

  useEffect(() => {
    if (!activo) return undefined;
    const temporizador = setTimeout(() => setCumplido(true), ms);
    return () => {
      clearTimeout(temporizador);
      setCumplido(false);
    };
  }, [activo, ms]);

  return activo && cumplido;
}
