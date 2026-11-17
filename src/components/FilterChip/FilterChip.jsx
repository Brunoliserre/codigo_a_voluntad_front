import * as Popover from '@radix-ui/react-popover';
import { useId, useRef, useState, useSyncExternalStore } from 'react';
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

const SELECTOR_TABULABLE = [
  'a[href]',
  'button',
  'input:not([type="hidden"])',
  'select',
  'textarea',
  'details > summary:first-of-type',
  '[tabindex]',
  '[contenteditable="true"]',
].join(',');

/**
 * Si el elemento se ve (y por lo tanto puede recibir el foco): sin display:none ni visibility:hidden propios o de un
 * ancestro (decisiones 10 y 23: la misma página trae controles que una media query oculta según el ancho) y fuera de
 * un <details> cerrado, salvo su <summary>.
 */
function seVe(elemento) {
  const detalle = elemento.closest('details:not([open])');
  if (detalle && !(elemento.localName === 'summary' && elemento.parentElement === detalle)) {
    return false;
  }
  if (typeof elemento.checkVisibility === 'function') {
    return elemento.checkVisibility({ visibilityProperty: true });
  }
  // Sin checkVisibility (jsdom, un navegador viejo): se recorre la cadena de ancestros con el estilo calculado.
  const visibilidad = getComputedStyle(elemento).visibility;
  if (visibilidad === 'hidden' || visibilidad === 'collapse') return false;
  for (let nodo = elemento; nodo; nodo = nodo.parentElement) {
    if (getComputedStyle(nodo).display === 'none') return false;
  }
  return true;
}

/**
 * Controles a los que llega Tab dentro de `raiz`, en orden. Deja afuera los deshabilitados, los ocultos (con el
 * atributo hidden o con CSS: ver `seVe`), los de tabindex negativo y las guardas de foco de Radix; de cada grupo de
 * botones de opción cuenta uno solo (el marcado o el primero), como hace el navegador.
 */
function tabulables(raiz) {
  const grupos = new Map();
  for (const radio of raiz.querySelectorAll('input[type="radio"][name]')) {
    const elegido = grupos.get(radio.name);
    if (!elegido || (radio.checked && !elegido.checked)) grupos.set(radio.name, radio);
  }
  return [...raiz.querySelectorAll(SELECTOR_TABULABLE)].filter(
    (elemento) =>
      !elemento.disabled &&
      (elemento.tabIndex >= 0 || elemento.localName === 'summary') &&
      !elemento.closest('[hidden], [inert], [data-radix-focus-guard]') &&
      seVe(elemento) &&
      (elemento.type !== 'radio' || !elemento.name || grupos.get(elemento.name) === elemento)
  );
}

/** El primer control tabulable que sigue a `origen` en la página, sin contar los de `excluir` (el panel). */
function siguienteTabulable(origen, excluir) {
  return tabulables(document.body).find(
    (elemento) =>
      origen.compareDocumentPosition(elemento) & Node.DOCUMENT_POSITION_FOLLOWING &&
      !origen.contains(elemento) &&
      !excluir?.contains(elemento)
  );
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
 *   «desplegable liviano, para menús, filtros y ayudas»); por debajo, hoja inferior (BottomSheet, Radix Dialog; decisión 11). Sin
 *   matchMedia (jsdom) se usa la hoja, que entra en cualquier ancho.
 * - 'desplegable' o 'hoja': fuerza uno (tests, /catalogo).
 *
 * Teclado y foco: el chip es un <button> con aria-expanded. Enter o Espacio lo abren y el foco va a la primera opción.
 * Esc cierra y devuelve el foco al chip; también vuelve al chip después de «Listo» o «Limpiar». En el desplegable,
 * tocar afuera o salir con Tab lo cierra: Tab desde el último control lleva el foco al control que sigue al chip en la
 * página y Shift+Tab desde el primero lo devuelve al chip (el panel va en un portal, así que el orden de Tab de la
 * página no lo incluye); la hoja es modal (foco atrapado, velo, título visible).
 *
 * Qué se aplica (decisiones 7 y 11 de la maqueta): por defecto, los filtros se aplican solos. Cada cambio llama a
 * `onAplicar(valores)` en el momento (la lista, en el orden de `opciones`) y la pantalla se actualiza sin esperar;
 * el pie lleva «Limpiar» (llama a `onAplicar([])` y cierra) y «Listo» (solo cierra). Cerrar de cualquier forma (Esc,
 * tocar afuera, «Cerrar» en la hoja) deja lo elegido, porque ya está aplicado.
 *
 * Excepción explícita: con `aplicarAlElegir={false}` lo elegido dentro del panel es un borrador. «Aplicar» llama a
 * `onAplicar(valores)` y cierra, y cerrar de otra forma descarta el borrador. Es el modo para un filtro que cuesta
 * mucho recalcular o que se confirma como un conjunto; ninguna pantalla lo usa hoy, y no se pide «Aplicar» en los
 * filtros de la lista (lineamientos U9).
 *
 * Ayuda (`ayuda`): una línea de contexto sobre el filtro, dentro del panel. En la hoja es la descripción del
 * BottomSheet (debajo del título); en el desplegable, un párrafo debajo de la leyenda, conectado con aria-describedby.
 * Es para avisos que van con el filtro («Incluye a los colectivos de alcance nacional»), no para errores.
 *
 * Atajo (`atajo`, solo con `multiple`): un botón arriba de las opciones, dentro del mismo grupo, que marca de una vez
 * un conjunto conocido de valores (Explorar: «Marcar mis habilidades (N)», las del perfil de la persona colaboradora).
 * Deja marcados exactamente esos valores (reemplaza lo elegido) y se aplica como cualquier otra elección. Si ya
 * están todos marcados, el mismo botón dice `textoQuitar` y los desmarca (quedan los demás que se hayan sumado). Los
 * valores que no están en `opciones` no cuentan. El foco al abrir sigue yendo a la primera opción; el atajo está justo
 * antes (Shift+Tab). Mientras `cargando`, en su lugar va `textoCargando` con la misma altura, así nada salta al
 * llegar; sin valores, va `sinValores` (por ejemplo, un aviso con un enlace para cargarlos) o nada.
 * Usar el atajo se anuncia en una región viva del panel (role="status", solo para lectores, como en Button y
 * MediosDeContacto): `anuncioMarcar(n)` o `anuncioQuitar(n)`, «Marcadas tus 3 habilidades». El foco queda en el
 * botón, que cambia de texto, y las casillas que cambian no se anuncian solas. Cada uso dibuja un nodo nuevo (`key`),
 * así repetirlo lo vuelve a decir.
 *
 * El chip NO toca la URL: la pantalla recibe `onAplicar` y sincroniza ?filtros (N-202).
 *
 * Controlado o no: con `valores` manda la pantalla (lo aplicado, por ejemplo leído de la URL) y tiene que actualizarlo
 * en `onAplicar`; sin `valores` (o con null, como un parámetro de URL ausente), el chip guarda lo aplicado y arranca con
 * `valoresIniciales`.
 *
 * @param {object} props
 * @param {string} props.etiqueta Nombre del filtro: «Habilidades». Es el texto del chip sin filtro.
 * @param {{ valor: string, rotulo: string }[]} props.opciones Por ejemplo, `opciones(EstadoProyecto)` de lib/enums.js.
 * @param {boolean} [props.multiple] true (por defecto): casillas, se eligen varias. false: botones de opción, una sola.
 * @param {string[]} [props.valores] Controlado: los valores aplicados.
 * @param {string[]} [props.valoresIniciales] No controlado: lo aplicado al empezar.
 * @param {(valores: string[]) => void} [props.onAplicar] Avisa lo aplicado. Siempre una lista (vacía si se limpió).
 * @param {boolean} [props.aplicarAlElegir] true (por defecto): aplica cada cambio en el momento y el pie dice «Listo».
 *   false: modo con borrador y botón «Aplicar» (excepción, ver arriba).
 * @param {'auto' | 'desplegable' | 'hoja'} [props.modo] Ver arriba.
 * @param {string} [props.leyenda] Título del panel y <legend> de las opciones. Por defecto, `etiqueta`.
 * @param {string} [props.ayuda] Una línea de ayuda dentro del panel, debajo del título. Sin ella, el panel no la dibuja.
 * @param {string} [props.textoAplicar] Solo con `aplicarAlElegir={false}`. Por defecto, «Aplicar».
 * @param {string} [props.textoLimpiar] Por defecto, «Limpiar».
 * @param {string} [props.textoListo] Por defecto, «Listo» (el pie con `aplicarAlElegir`).
 * @param {object} [props.atajo] Ver arriba. Sin él (o con `multiple={false}`), el panel no lo dibuja.
 * @param {string[]} [props.atajo.valores] Los valores que marca. Vacío: se muestra `sinValores`.
 * @param {string} props.atajo.textoMarcar «Marcar mis habilidades»; el botón suma la cantidad: «… (3)».
 * @param {string} props.atajo.textoQuitar «Quitar mis habilidades», cuando ya están todos marcados.
 * @param {boolean} [props.atajo.cargando] true mientras se averiguan los valores.
 * @param {string} [props.atajo.textoCargando] Lo que se ve mientras `cargando`. Por defecto, «Cargando…».
 * @param {import('react').ReactNode} [props.atajo.sinValores] Lo que va en lugar del botón si no hay valores.
 * @param {(cantidad: number) => string} [props.atajo.anuncioMarcar] Lo que se anuncia al marcar. Por defecto,
 *   «Marcadas N opciones».
 * @param {(cantidad: number) => string} [props.atajo.anuncioQuitar] Lo que se anuncia al quitar. Por defecto,
 *   «Quitadas N opciones».
 * @param {string} [props.className] Va al chip.
 */
export default function FilterChip({
  etiqueta,
  opciones = [],
  multiple = true,
  valores,
  valoresIniciales = [],
  onAplicar,
  aplicarAlElegir = true,
  modo = 'auto',
  leyenda,
  ayuda,
  textoAplicar = 'Aplicar',
  textoLimpiar = 'Limpiar',
  textoListo = 'Listo',
  atajo,
  className,
}) {
  // null cuenta como «sin valores»: un parámetro de URL ausente no vuelve controlado al chip ni lo rompe.
  const controlado = valores != null;
  const [aplicadosPropios, setAplicadosPropios] = useState(valoresIniciales ?? []);
  const [abierto, setAbierto] = useState(false);
  const [borrador, setBorrador] = useState([]);
  const modoPanel = useModoPanel(modo);
  const nombre = useId();
  const leyendaId = useId();
  const ayudaId = useId();
  const chipRef = useRef(null);
  // Al salir con Tab el foco ya se movió: que Radix no lo devuelva al chip al cerrar.
  const salioConTab = useRef(false);
  // { texto, vez }: lo que dice la región viva del atajo. `vez` cambia la key, así el mismo texto se vuelve a anunciar
  const [anuncioDelAtajo, setAnuncioDelAtajo] = useState(null);

  const aplicados = controlado ? valores : aplicadosPropios;
  const lista = opciones ?? [];
  const elegidas = lista.filter((opcion) => aplicados.includes(opcion.valor));
  const enPanel = aplicarAlElegir ? aplicados : borrador;
  const titulo = leyenda ?? etiqueta;

  function cambiarAbierto(siguiente) {
    if (siguiente) setBorrador(elegidas.map((opcion) => opcion.valor));
    setAnuncioDelAtajo(null);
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
      siguiente = lista.map((opcion) => opcion.valor).filter((v) => conjunto.has(v));
    } else {
      siguiente = [valor];
    }
    setBorrador(siguiente);
    if (aplicarAlElegir) aplicar(siguiente, false);
  }

  // El atajo: sus valores que están entre las opciones, en el orden de las opciones.
  const conAtajo = multiple && atajo != null;
  const delAtajo = new Set(atajo?.valores ?? []);
  const valoresDelAtajo = lista.map((opcion) => opcion.valor).filter((v) => delAtajo.has(v));
  const atajoMarcado =
    valoresDelAtajo.length > 0 && valoresDelAtajo.every((v) => enPanel.includes(v));

  function usarAtajo() {
    const siguiente = atajoMarcado ? enPanel.filter((v) => !delAtajo.has(v)) : [...valoresDelAtajo];
    const cantidad = valoresDelAtajo.length;
    const texto = atajoMarcado
      ? (atajo.anuncioQuitar?.(cantidad) ??
        (cantidad === 1 ? 'Quitada 1 opción' : `Quitadas ${cantidad} opciones`))
      : (atajo.anuncioMarcar?.(cantidad) ??
        (cantidad === 1 ? 'Marcada 1 opción' : `Marcadas ${cantidad} opciones`));
    setAnuncioDelAtajo((anterior) => ({ texto, vez: (anterior?.vez ?? 0) + 1 }));
    setBorrador(siguiente);
    if (aplicarAlElegir) aplicar(siguiente, false);
  }

  function limpiar() {
    setBorrador([]);
    aplicar([], true);
  }

  const chip = (
    <button
      ref={chipRef}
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
      {!hoja && ayuda && (
        <p id={ayudaId} className={styles.ayuda}>
          {ayuda}
        </p>
      )}
      {conAtajo && (
        <div className={styles.atajo}>
          {atajo.cargando ? (
            <p className={styles.atajoEspera}>{atajo.textoCargando ?? 'Cargando…'}</p>
          ) : valoresDelAtajo.length > 0 ? (
            <Button variante="sutil" tamano="chico" onClick={usarAtajo}>
              {`${atajoMarcado ? atajo.textoQuitar : atajo.textoMarcar} (${valoresDelAtajo.length})`}
            </Button>
          ) : (
            atajo.sinValores
          )}
          <span role="status" className="visually-hidden">
            {anuncioDelAtajo ? (
              <span key={anuncioDelAtajo.vez}>{anuncioDelAtajo.texto}</span>
            ) : null}
          </span>
        </div>
      )}
      {lista.map((opcion) =>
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
        descripcion={ayuda}
        pie={pie}
      >
        {campos}
      </BottomSheet>
    );
  }

  /* Radix rodea el desplegable con un FocusScope en bucle: Tab desde el último control volvería al primero. Acá se
     sale del panel antes de que lo haga. */
  function alTeclearEnPanel(evento) {
    if (evento.key !== 'Tab' || evento.altKey || evento.ctrlKey || evento.metaKey) return;
    const controles = tabulables(evento.currentTarget);
    if (controles.length === 0) return;
    const enfocado = document.activeElement;
    const chipActual = chipRef.current;
    if (evento.shiftKey && enfocado === controles[0]) {
      evento.preventDefault();
      chipActual?.focus();
      setAbierto(false);
    } else if (!evento.shiftKey && enfocado === controles[controles.length - 1]) {
      const siguiente = chipActual && siguienteTabulable(chipActual, evento.currentTarget);
      evento.preventDefault();
      if (siguiente) {
        salioConTab.current = true;
        siguiente.focus();
        if (document.activeElement !== siguiente) {
          // El control no aceptó el foco (algo lo oculta de una forma que `seVe` no ve): el foco vuelve al chip.
          salioConTab.current = false;
          chipActual.focus();
        }
      } else {
        // No hay nada después del chip en la página: el foco vuelve al chip.
        chipActual?.focus();
      }
      setAbierto(false);
    }
  }

  // Como la hoja (BottomSheet): el foco va a la primera opción aunque antes esté el atajo.
  function alAbrirFoco(evento) {
    const opcion = evento.currentTarget.querySelector('input:not([disabled])');
    if (opcion) {
      evento.preventDefault();
      opcion.focus();
    }
  }

  function alCerrarFoco(evento) {
    if (salioConTab.current) {
      salioConTab.current = false;
      evento.preventDefault();
    }
  }

  return (
    <Popover.Root open={abierto} onOpenChange={cambiarAbierto}>
      <Popover.Trigger asChild>{chip}</Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          className={styles.panel}
          align="start"
          aria-labelledby={leyendaId}
          aria-describedby={ayuda ? ayudaId : undefined}
          onKeyDown={alTeclearEnPanel}
          onOpenAutoFocus={alAbrirFoco}
          onCloseAutoFocus={alCerrarFoco}
        >
          {campos}
          <div className={styles.pie}>{pie}</div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
