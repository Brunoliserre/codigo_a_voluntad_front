// Numeración de las postulaciones sin nombre (decisión 34 del 14/11, con el ajuste de la auditoría C4): la
// pantalla numera por perfil, por orden de llegada (1, 2, 3 dentro de Back-end; 1, 2 dentro de Diseño), y cuenta
// en una sola serie todas las postulaciones sin nombre de ese perfil: las anónimas y las no anónimas que hoy llegan
// sin `colaboradora`. Así dos tarjetas del mismo perfil nunca se llaman igual. Las que tienen nombre no llevan
// número ni se cuentan. Ese N es la prop `numero` de PostulanteCard.

/** «Postulación anónima 2». Sin número: «Postulación anónima». */
export const nombreAnonima = (numero) =>
  numero ? `Postulación anónima ${numero}` : 'Postulación anónima';

/**
 * «Postulación 2»: una no anónima pendiente cuyo nombre todavía no llega del backend (dependencia nueva
 * «identidad de la pendiente no anónima», decisión 27). Provisorio: cuando el backend mande el nombre, no se usa
 * más.
 */
export const nombrePostulacion = (numero) => (numero ? `Postulación ${numero}` : 'Postulación');
