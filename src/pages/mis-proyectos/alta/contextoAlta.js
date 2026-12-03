import { createContext, useContext } from 'react';

/**
 * Lo que comparten los tres pasos del alta con la pantalla (NewProject.jsx). Los valores del formulario van por el
 * contexto de react-hook-form; esto es lo demás:
 *
 * - `habilidades`      la consulta de useHabilidades (las opciones del paso 2 y los nombres del resumen).
 * - `hoy`              la fecha mínima de cierre, año-mes-día.
 * - `idBase`           prefijo de los ids de los títulos y botones de cada perfil (único por pantalla).
 * - `abierto`          el índice del perfil desplegado, o null si están todos plegados (decisión 52: uno a la vez).
 * - `nuevo`            el índice del perfil que se carga por primera vez (nunca se plegó), o null.
 * - `abrirPerfil(i)`   despliega un perfil y pliega el resto; con null los pliega a todos.
 * - `abrirPerfilNuevo(i)` igual, para el perfil que acaba de agregarse: queda como `nuevo`.
 * - `pedirFoco(...)`   mueve el foco después del próximo dibujo: `{ campo }` a un campo del formulario o `{ id }` a un
 *                      elemento por su id. Hace falta esperar: el campo puede estar en un perfil que recién se despliega.
 * - `irAlCampo(campo)` despliega el perfil del campo, si es de un perfil, y le da el foco.
 */
export const ContextoAlta = createContext(null);

export function useAlta() {
  const contexto = useContext(ContextoAlta);
  if (!contexto) throw new Error('useAlta() tiene que usarse dentro del alta de proyecto.');
  return contexto;
}

export const idDeTituloDePerfil = (idBase, indice) => `${idBase}-perfil-${indice}-titulo`;
export const idDeEditarPerfil = (idBase, indice) => `${idBase}-perfil-${indice}-editar`;
export const idDeAgregarPerfil = (idBase) => `${idBase}-agregar-perfil`;
