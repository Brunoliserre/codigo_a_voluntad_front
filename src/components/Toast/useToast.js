import { useContext } from 'react';
import { ContextoToast } from './contexto.js';

/**
 * Muestra un aviso breve que confirma algo que ya pasó.
 *
 *   const { mostrar } = useToast();
 *   await retirar(id);
 *   mostrar('Retiraste tu postulación a «Registro de raciones»');
 *
 * - `mostrar(texto, { duracion })`: reemplaza al aviso anterior, si había uno. `duracion` en ms (6000 por defecto).
 * - `cerrar()`: saca el aviso que esté a la vista.
 * El aviso no mueve el foco: el foco queda donde lo dejó la pantalla. Va dentro de <ToastProvider>.
 */
export default function useToast() {
  const contexto = useContext(ContextoToast);
  if (!contexto) throw new Error('useToast() tiene que usarse dentro de <ToastProvider>.');
  return contexto;
}
