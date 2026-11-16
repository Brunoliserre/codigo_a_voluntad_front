import { createContext, useContext } from 'react';

/**
 * Lo que comparten los pasos del registro y que no es un valor del formulario: el rol, los ids de los campos, las
 * listas que vienen de la API y los avisos de la pantalla. Los valores van por react-hook-form (useFormContext).
 *
 * Mi perfil y Mi organización (src/pages/mi-cuenta/) dibujan los mismos pasos con `modo: 'edicion'`, que cambia
 * algunos textos, y suman:
 * - `avisosDeMedios`: `{ medioEmail?, medioWhatsapp?, medioSms? }`, la nota de un medio repetido que se quita al guardar.
 * - `sinHabilidades`, `sinMedios`: el perfil llegó sin habilidades o sin medios (los textos de vacío de la ficha).
 */
export const ContextoRegistro = createContext(null);

export const useRegistro = () => useContext(ContextoRegistro);
