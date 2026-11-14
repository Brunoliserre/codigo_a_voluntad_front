import * as Popover from '@radix-ui/react-popover';
import { useId, useState, useSyncExternalStore } from 'react';
import BottomSheet from '../BottomSheet/BottomSheet.jsx';
import Button from '../Button/Button.jsx';
import Checkbox from '../Checkbox/Checkbox.jsx';
import Icon from '../Icon/Icon.jsx';
import styles from './FilterChip.module.css';

/* El mismo valor que --medida-quiebre-medio (tokens.css): las media queries y matchMedia no leen custom properties. */
const CONSULTA_ESCRITORIO = '(min-width: 48em)';

const hayMatchMedia = () =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function';

function suscribirAncho(avisar) {
  if (!hayMatchMedia()) return () => {};
  const consulta = window.matchMedia(CONSULTA_ESCRITORIO);
  consulta.addEventListener('change', avisar);
  return () => consulta.removeEventListener('change', avisar);
}

// Sin matchMedia (jsdom, un navegador viejo) se elige la hoja: entra en cualquier ancho, el desplegable no.
const esEscritorio = () => hayMatchMedia() && window.matchMedia(CONSULTA_ESCRITORIO).matches;

/** Modo del panel según el ancho: 'desplegable' desde 48em, 'hoja' por debajo. Se recalcula al cambiar el ancho. */
function useModoPanel(modo = 'auto') {
  const escritorio = useSyncExternalStore(suscribirAncho, esEscritorio, () => false);
  if (modo === 'desplegable' || modo === 'hoja') return modo;
  return escritorio ? 'desplegable' : 'hoja';
}

/** Lo que dice el chip: el filtro solo, la opción elegida o «Filtro · N». */
function rotuloDelChip(etiqueta, elegidas) {
  if (elegidas.length === 0) return <span>{etiqueta}</span>;
  if (elegidas.length === 1) {
    return (
      <span>
        <span className="visually-hidden">{`${etiqueta}:`}</span> {elegidas[0].rotulo}
      </span>
    );
  }
  return (
    <span>
      {etiqueta}
      <span aria-hidden="true"> · {elegidas.length}</span>
      <span className="visually-hidden">: {elegidas.length} opciones elegidas</span>
    </span>
  );
}

/**
 * Chip de filtro con sus opciones (Explorar, Buscar colaboradoras). El chip dice el filtro y lo elegido: «Habilidades»
 * sin filtro, «Diseño UX/UI» con una opción (el lector oye «Habilidades: Diseño UX/UI») y «Habilidades · 2» con
 * varias. Un chip activo además cambia de fondo y de contorno, pero lo que lo distingue es el texto.
 *
 * Dónde se abren las opciones (`modo`):
 * - 'auto' (por defecto): se decide con matchMedia('(min-width: 48em)'), el quiebre --medida-quiebre-medio, y se
 *   recalcula al cambiar el ancho. Desde 48em, desplegable liviano debajo del chip (Radix Popover, lineamientos 3:
 *   «desplegable liviano para filtros»); por debajo, hoja inferior (BottomSheet, Radix Dialog; decisión 11). Sin
 *   matchMedia (jsdom) se usa la hoja, que entra en cualquier ancho.
 * - 'desplegable' o 'hoja': fuerza uno (tests, /catalogo).
 *
 * Teclado y foco: el chip es un <button> con aria-expanded. Enter o Espacio lo abren y el foco va a la primera opción.
 * Esc cierra y devuelve el foco al chip; también vuelve al chip después de «Aplicar» o «Limpiar». En el desplegable,
 * tocar afuera o salir con Tab lo cierra; la hoja es modal (foco atrapado, velo, título visible).
 *
 * Qué se aplica: lo elegido dentro del panel es un borrador. «Aplicar» llama a `onAplicar(valores)` con la lista de
 * valores (en el orden de `opciones`) y cierra. «Limpiar» llama a `onAplicar([])` y cierra. Cerrar de otra forma (Esc,
 * tocar afuera, «Cerrar» en la hoja) descarta el borrador. Con `aplicarAlElegir` no hay borrador: cada cambio llama a
 * `onAplicar` en el momento y el botón del pie dice «Listo» (solo cierra), como los filtros de la maqueta
 * (decisiones 7 y 11).
 *
 * El chip NO toca la URL: la pantalla recibe `onAplicar` y sincroniza ?filtros (N-202). D11: el chip de provincia no
 * se dibuja hasta que exista X-05.
 *
 * Controlado o no: con `valores` manda la pantalla (lo aplicado, por ejemplo leído de la URL) y tiene que actualizarlo
 * en `onAplicar`; sin `valores`, el chip guarda lo aplicado y arranca con `valoresIniciales`.
 *
 * @param {object} props
 * @param {string} props.etiqueta Nombre del filtro: «Habilidades». Es el texto del chip sin filtro.
 * @param {{ valor: string, rotulo: string }[]} props.opciones Por ejemplo, `opciones(EstadoProyecto)` de lib/enums.js.
 * @param {boolean} [props.multiple] true (por defecto): casillas, se eligen varias. false: botones de opción, una sola.
 * @param {string[]} [props.valores] Controlado: los valores aplicados.
 * @param {string[]} [props.valoresIniciales] No controlado: lo aplicado al empezar.
 * @param {(valores: string[]) => void} [props.onAplicar] Avisa lo aplicado. Siempre una lista (vacía si se limpió).
 * @param {boolean} [props.aplicarAlElegir] Aplica cada cambio en el momento; el pie dice «Listo».
 * @param {'auto' | 'desplegable' | 'hoja'} [props.modo] Ver arriba.
 * @param {string} [props.leyenda] Título del panel y <legend> de las opciones. Por defecto, `etiqueta`.
 * @param {string} [props.textoAplicar] Por defecto, «Aplicar».
 * @param {string} [props.textoLimpiar] Por defecto, «Limpiar».
 * @param {string} [props.textoListo] Por defecto, «Listo».
 * @param {string} [props.className] Va al chip.
 */
export default function FilterChip({
  etiqueta,
  opciones = [],
  multiple = true,
  valores,
  valoresIniciales = [],
  onAplicar,
  aplicarAlElegir = false,
  modo = 'auto',
  leyenda,
  textoAplicar = 'Aplicar',
  textoLimpiar = 'Limpiar',
  textoListo = 'Listo',
  className,
}) {
  const controlado = valores !== undefined;
  const [aplicadosPropios, setAplicadosPropios] = useState(valoresIniciales);
  const [abierto, setAbierto] = useState(false);
  const [borrador, setBorrador] = useState([]);
  const modoPanel = useModoPanel(modo);
  const nombre = useId();
  const leyendaId = useId();

  const aplicados = controlado ? valores : aplicadosPropios;
  const elegidas = opciones.filter((opcion) => aplicados.includes(opcion.valor));
  const enPanel = aplicarAlElegir ? aplicados : borrador;
  const titulo = leyenda ?? etiqueta;

  function cambiarAbierto(siguiente) {
    if (siguiente) setBorrador(elegidas.map((opcion) => opcion.valor));
    setAbierto(siguiente);
  }

  function aplicar(lista, cerrar) {
    if (!controlado) setAplicadosPropios(lista);
    onAplicar?.(lista);
    if (cerrar) setAbierto(false);
  }

  function elegir(valor, marcada) {
    let siguiente;
    if (multiple) {
      const conjunto = new Set(enPanel);
      if (marcada) conjunto.add(valor);
      else conjunto.delete(valor);
      siguiente = opciones.map((opcion) => opcion.valor).filter((v) => conjunto.has(v));
    } else {
      siguiente = [valor];
    }
    setBorrador(siguiente);
    if (aplicarAlElegir) aplicar(siguiente, false);
  }

  function limpiar() {
    setBorrador([]);
    aplicar([], true);
  }

  const chip = (
    <button
      type="button"
      className={[styles.chip, className].filter(Boolean).join(' ')}
      data-activo={elegidas.length > 0 || undefined}
    >
      {rotuloDelChip(etiqueta, elegidas)}
      <Icon nombre="desplegar" className={styles.flecha} />
    </button>
  );

  const hoja = modoPanel === 'hoja';

  const campos = (
    <fieldset className={styles.grupo}>
      <legend id={leyendaId} className={hoja ? 'visually-hidden' : styles.leyenda}>
        {titulo}
      </legend>
      {opciones.map((opcion) =>
        multiple ? (
          <Checkbox
            key={opcion.valor}
            etiqueta={opcion.rotulo}
            name={nombre}
            value={opcion.valor}
            checked={enPanel.includes(opcion.valor)}
            onChange={(evento) => elegir(opcion.valor, evento.target.checked)}
          />
        ) : (
          <label key={opcion.valor} className={styles.opcion}>
            <input
              type="radio"
              className={styles.marca}
              name={nombre}
              value={opcion.valor}
              checked={enPanel.includes(opcion.valor)}
              onChange={() => elegir(opcion.valor, true)}
            />
            <span>{opcion.rotulo}</span>
          </label>
        )
      )}
    </fieldset>
  );

  const pie = (
    <>
      <Button variante="sutil" tamano="chico" onClick={limpiar}>
        {textoLimpiar}
      </Button>
      {aplicarAlElegir ? (
        <Button variante="principal" tamano="chico" onClick={() => setAbierto(false)}>
          {textoListo}
        </Button>
      ) : (
        <Button variante="principal" tamano="chico" onClick={() => aplicar(enPanel, true)}>
          {textoAplicar}
        </Button>
      )}
    </>
  );

  if (hoja) {
    return (
      <BottomSheet
        abierta={abierto}
        onAbiertaChange={cambiarAbierto}
        disparador={chip}
        titulo={titulo}
        pie={pie}
      >
        {campos}
      </BottomSheet>
    );
  }

  return (
    <Popover.Root open={abierto} onOpenChange={cambiarAbierto}>
      <Popover.Trigger asChild>{chip}</Popover.Trigger>
      <Popover.Portal>
        <Popover.Content className={styles.panel} align="start" aria-labelledby={leyendaId}>
          {campos}
          <div className={styles.pie}>{pie}</div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
