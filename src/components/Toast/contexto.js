import { createContext } from 'react';

/** Lo que entrega useToast(): `{ mostrar, cerrar }`. Lo provee <ToastProvider>. */
export const ContextoToast = createContext(null);

/** Cuánto dura un aviso en pantalla si nadie lo toca (decisión 19 de la maqueta). */
export const DURACION_AVISO_MS = 6000;
