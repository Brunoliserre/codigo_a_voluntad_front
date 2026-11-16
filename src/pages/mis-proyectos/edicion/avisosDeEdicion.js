import { FRASES } from '../../../lib/errores.js';

/**
 * Los avisos de error al guardar la edición (ficha bruno-mis-proyectos.md, «Edición»). Cada uno es
 * `{ titulo, detalle?, accion? }`: EditProject.jsx los arma según qué pasó y /catalogo los muestra sin provocar el
 * error. `detalle` es una lista de párrafos. `accion` dice qué botón lleva el aviso:
 *
 * - `'recargar'`  «Volver a cargar»: trae el proyecto como quedó y descarta lo escrito. Para los conflictos: alguien
 *                 lo cambió, o ya está finalizado, y la persona tiene que revisar cómo quedó antes de seguir.
 * - `'reintentar'` «Reintentar»: vuelve a guardar lo mismo. Para un error del servidor, que no depende de lo escrito.
 */

/** Un 409: el proyecto está finalizado, o lo cambió otro pedido. La frase es la del error. */
export const avisoDeConflicto = (frase) => ({ titulo: frase, accion: 'recargar' });

/** Un error del servidor sin campos (un 5xx): no se guardó, lo escrito sigue y se puede volver a intentar. */
export const avisoDeServidor = (frase) => ({
  titulo: 'No pudimos guardar los cambios',
  detalle: [frase, 'Lo que escribiste sigue acá.'],
  accion: 'reintentar',
});

/** Sin respuesta al enviar: no se sabe si se guardó, así que no se afirma nada (lineamientos 4). */
export const avisoDeCorte = () => ({
  titulo: FRASES.CORTE_AL_ENVIAR,
  detalle: ['Lo que escribiste sigue acá.'],
});

/** Un 403 o un 404 al guardar: la frase del error, sin botones. */
export const avisoSimple = (frase) => ({ titulo: frase });
