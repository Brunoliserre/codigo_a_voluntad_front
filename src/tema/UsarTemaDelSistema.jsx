import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import Button from '../components/Button/Button.jsx';
import { guardarTema, useTema } from './tema.js';

/**
 * Vuelta al tema del sistema (N-401, decisión 60): un botón «Usar el tema del sistema» (Button sutil y chico) que
 * solo está cuando hay un tema fijado con el InterruptorDeTema. Borra la elección guardada y el interruptor vuelve a
 * mostrar el tema del dispositivo. Va en el pie.
 *
 * Al tocarlo el botón deja de estar: para que el foco no caiga en el <body>, pasa a una línea que lo dice («Ahora
 * se usa el tema del sistema.»), y el lector de pantalla la lee.
 *
 * Props
 * - `className` va al contenedor.
 */
export default function UsarTemaDelSistema({ className }) {
  const [tema] = useTema();
  const [recienVuelto, setRecienVuelto] = useState(false);
  const avisoRef = useRef(null);
  const fijado = tema !== 'sistema';

  function alTocar() {
    flushSync(() => {
      guardarTema('sistema');
      setRecienVuelto(true);
    });
    avisoRef.current?.focus();
  }

  return (
    <div className={className}>
      {fijado && (
        <Button variante="sutil" tamano="chico" onClick={alTocar}>
          Usar el tema del sistema
        </Button>
      )}
      {!fijado && recienVuelto && (
        <p ref={avisoRef} tabIndex={-1}>
          Ahora se usa el tema del sistema.
        </p>
      )}
    </div>
  );
}
