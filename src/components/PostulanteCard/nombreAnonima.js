/**
 * «Postulación anónima 2». La numeración es propia de cada perfil (decisión 8 del 14/11): la pantalla cuenta las
 * anónimas de cada perfil por separado y por orden de llegada (1, 2, 3 dentro de Back-end; 1, 2 dentro de
 * Diseño). Las postulaciones con nombre no llevan número ni se cuentan. Sin número: «Postulación anónima».
 */
export const nombreAnonima = (numero) =>
  numero ? `Postulación anónima ${numero}` : 'Postulación anónima';
