import { createContext, useContext } from 'react';

/**
 * Lo que comparten los pasos del registro y que no es un valor del formulario: el rol, los ids de los campos, las
 * listas que vienen de la API y los avisos de la pantalla. Los valores van por react-hook-form (useFormContext).
 */
export const ContextoRegistro = createContext(null);

export const useRegistro = () => useContext(ContextoRegistro);
