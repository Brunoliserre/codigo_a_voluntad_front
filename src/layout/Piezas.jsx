import { inicialesDe, insigniaSinLeer, textoSinLeer } from './destinos.js';
import styles from './Piezas.module.css';

/**
 * Piezas chicas que comparten la cabecera, la barra inferior y el menú de cuenta. Son internas del layout.
 */

/**
 * Círculo con las iniciales de la cuenta. Decorativo: el nombre siempre está en texto al lado (o oculto para el
 * lector de pantalla).
 * @param {{ nombre: string, chico?: boolean }} props `chico`: el de la barra inferior.
 */
export function Avatar({ nombre, chico = false }) {
  return (
    <span className={`${styles.avatar} ${chico ? styles.chico : ''}`} aria-hidden="true">
      {inicialesDe(nombre)}
    </span>
  );
}

/**
 * Contador de mensajes sin leer, lo que se ve: el número (o «99+»). Es aria-hidden; lo que se lee lo pone
 * <SinLeerOculto> DESPUÉS del rótulo, dentro del mismo enlace, así el nombre accesible queda «Mensajes, 3 sin leer».
 * El color acompaña: la señal es el número. Con 0 o sin dato no dibuja nada.
 * @param {{ cantidad?: number, flotante?: boolean }} props `flotante`: va sobre el ícono (barra inferior).
 */
export function Insignia({ cantidad, flotante = false }) {
  if (!(cantidad > 0)) return null;
  return (
    <span className={`${styles.insignia} ${flotante ? styles.flotante : ''}`} aria-hidden="true">
      {insigniaSinLeer(cantidad)}
    </span>
  );
}

/** Lo que se lee del contador: «, 3 sin leer», oculto a la vista. Con 0 o sin dato no dibuja nada. */
export function SinLeerOculto({ cantidad }) {
  if (!(cantidad > 0)) return null;
  return <span className="visually-hidden">{textoSinLeer(cantidad)}</span>;
}
