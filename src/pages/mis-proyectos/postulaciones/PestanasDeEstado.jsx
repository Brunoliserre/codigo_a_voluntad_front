import { useRef } from 'react';
import Select from '../../../components/Select/Select.jsx';
import useEscritorio from '../../../layout/useEscritorio.js';
import { PESTANAS } from './listaDelProyecto.js';
import styles from './Postulaciones.module.css';

/**
 * Las pestañas por estado de un perfil (decisión 54): «Pendientes (2)», «En el equipo (1)», … «Todas (3)».
 *
 * - Escritorio: tablist de ARIA. Solo la pestaña elegida está en el orden de Tab; las flechas, Inicio y Fin mueven el
 *   foco entre pestañas y la pestaña se activa a mano, con Enter o Espacio (activación manual: así no se encadenan
 *   anuncios al recorrerlas). El panel lo dibuja la pantalla con `idPanel` y `idPestana(clave)`.
 * - Celular: un Select nativo «Estado» con las mismas opciones; su nombre accesible suma el perfil («Estado,
 *   Back-end»).
 *
 * @param {object} props
 * @param {string} props.perfil El nombre del perfil, para los nombres accesibles.
 * @param {Record<string, number>} props.cantidades Por clave de pestaña (cantidadesPorPestana).
 * @param {string} props.activa La clave de la pestaña elegida.
 * @param {(clave: string) => void} props.onCambiar
 * @param {string} props.idPanel El id del panel de la lista.
 * @param {(clave: string) => string} props.idPestana El id de cada pestaña.
 */
export default function PestanasDeEstado({
  perfil,
  cantidades,
  activa,
  onCambiar,
  idPanel,
  idPestana,
}) {
  const escritorio = useEscritorio();
  const pestanas = useRef(new Map());

  if (!escritorio) {
    return (
      <Select
        id={`${idPanel}-estado`}
        className={styles.selectorDeEstado}
        etiqueta={
          <>
            Estado<span className="visually-hidden">, {perfil}</span>
          </>
        }
        value={activa}
        onChange={(evento) => onCambiar(evento.target.value)}
        aria-controls={idPanel}
        opciones={PESTANAS.map(({ clave, rotulo }) => ({
          valor: clave,
          rotulo: `${rotulo} (${cantidades[clave]})`,
        }))}
      />
    );
  }

  function moverFoco(evento, indice) {
    const destinos = {
      ArrowRight: (indice + 1) % PESTANAS.length,
      ArrowLeft: (indice - 1 + PESTANAS.length) % PESTANAS.length,
      Home: 0,
      End: PESTANAS.length - 1,
    };
    if (!(evento.key in destinos)) return;
    evento.preventDefault();
    pestanas.current.get(PESTANAS[destinos[evento.key]].clave)?.focus();
  }

  return (
    <div
      role="tablist"
      aria-label={`Estado de las postulaciones de ${perfil}`}
      className={styles.pestanas}
    >
      {PESTANAS.map(({ clave, rotulo }, indice) => {
        const elegida = clave === activa;
        return (
          <button
            key={clave}
            ref={(el) => pestanas.current.set(clave, el)}
            type="button"
            role="tab"
            id={idPestana(clave)}
            aria-selected={elegida}
            aria-controls={idPanel}
            tabIndex={elegida ? 0 : -1}
            className={styles.pestana}
            onKeyDown={(evento) => moverFoco(evento, indice)}
            onClick={() => onCambiar(clave)}
          >
            {rotulo} <span aria-hidden="true">({cantidades[clave]})</span>
            <span className="visually-hidden">, {cantidades[clave]}</span>
          </button>
        );
      })}
    </div>
  );
}
