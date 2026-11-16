import { createContext, useContext } from 'react';

/**
 * ¿Esta pantalla se está dibujando como muestra de /catalogo? Lo dice <MuestraDePantalla> (MuestraDePantalla.jsx),
 * que envuelve cada variante de una vista de estados. En la app no hay proveedor y vale lo de afuera de la muestra.
 *
 * CONVENCIÓN DE ENCABEZADOS (una sola para todas las pantallas). La vista de una entrada del catálogo ya pone el
 * <h1> (el título de la entrada) y un <h2> por variante (entradas.js). Una pantalla dentro de una muestra baja todos
 * sus niveles DOS pasos: su <h1> pasa a <h3>, su <h2> a <h4>, y así hasta <h6>. La pantalla no recibe una prop para
 * esto: escribe el nivel que tiene en la app y lo resuelve el contexto.
 *
 *   import Encabezado from '../../catalogo/Encabezado.jsx';
 *   <Encabezado nivel={1} ref={tituloRef} tabIndex={-1}>Explorar proyectos</Encabezado>  // <h1> en la app, <h3> acá
 *
 *   import { useEnMuestra, useNivelDeTitulo } from '../../catalogo/enMuestra.js';
 *   <EmptyState nivel={useNivelDeTitulo(2)} … />   // un componente que recibe el nivel por prop
 *   <ErrorPage nivelTitulo={useNivelDeTitulo(1)} enfocar={!enMuestra} … />
 *
 * Además, dentro de una muestra la pantalla NO pone el título de la pestaña (la pestaña es la del catálogo) y NO mueve
 * el foco al montarse (en una vista hay muchas muestras a la vez y se lo disputarían): las dos cosas se preguntan con
 * `useEnMuestra()`.
 *
 * Este archivo no importa nada del catálogo (solo React): una pantalla de la app lo puede importar sin sumar al build
 * de producción nada más que este contexto.
 */

/** Cuántos niveles baja una pantalla dentro de una muestra: la vista ya usa el <h1> y el <h2>. */
export const NIVELES_DE_LA_VISTA = 2;

/** @type {import('react').Context<{ enMuestra: boolean, desplazamiento: number }>} */
export const ContextoDeMuestra = createContext({ enMuestra: false, desplazamiento: 0 });

/** true si la pantalla se dibuja dentro de <MuestraDePantalla>. */
export function useEnMuestra() {
  return useContext(ContextoDeMuestra).enMuestra;
}

/** Corrige un nivel de encabezado de 1 a 6 sin pasarse. */
export const nivelValido = (nivel) => Math.min(6, Math.max(1, Math.round(Number(nivel) || 1)));

/**
 * El nivel real de un encabezado que en la app es `nivel`: el mismo en la app y dos más dentro de una muestra (sin
 * pasar de 6).
 * @param {number} [nivel] el nivel en la app, de 1 a 6 (por defecto 1)
 */
export function useNivelDeTitulo(nivel = 1) {
  const { desplazamiento } = useContext(ContextoDeMuestra);
  return nivelValido(nivelValido(nivel) + desplazamiento);
}
