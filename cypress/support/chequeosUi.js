/**
 * Chequeos de UI sobre /catalogo (N-110, D27) y sobre todas las rutas (N-302). Cada función recibe la `window` de la página bajo prueba, mide el DOM
 * real y devuelve una lista de problemas { regla, detalle }; no lanza nada, para que el spec junte todos los problemas
 * de una entrada antes de fallar. No usa globals del runner: todo sale de `win`.
 */

/** Mínimo de lado de un control (D27). */
export const LADO_MINIMO = 44;
/** Holgura para el redondeo de subpíxeles: un control de 43,6 px por el redondeo del navegador no es un error. */
const HOLGURA = 0.5;
/** Texto mínimo, fuera del enlace, para que un enlace dentro de un <p> cuente como «en línea» (WCAG 2.5.8). */
const TEXTO_CORRIDO_MINIMO = 10;

const CONTROLES = [
  'button',
  'a[href]',
  'input:not([type="hidden"])',
  'select',
  'textarea',
  'summary',
  '[role="button"]',
  '[role="tab"]',
  '[role="menuitem"]',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

const ETIQUETAS_SIN_CAJA = new Set([
  'SCRIPT',
  'STYLE',
  'LINK',
  'META',
  'TEMPLATE',
  'NOSCRIPT',
  'HEAD',
]);

/** Un elemento que el usuario ve: con caja, sin display:none ni visibility:hidden (propios o heredados). */
export function esVisible(win, el) {
  const caja = el.getBoundingClientRect();
  if (caja.width === 0 && caja.height === 0) return false;
  if (typeof el.checkVisibility === 'function') {
    return el.checkVisibility({ visibilityProperty: true, checkVisibilityCSS: true });
  }
  return win.getComputedStyle(el).visibility !== 'hidden';
}

/**
 * Elemento oculto a la vista pero presente para lectores de pantalla (.visually-hidden y variantes): una caja de
 * 1 px, o dentro de un ancestro de 1 px que recorta (overflow o clip). No es un objetivo táctil.
 */
export function estaOcultoVisualmente(win, el) {
  for (let nodo = el; nodo && nodo !== win.document.body; nodo = nodo.parentElement) {
    const caja = nodo.getBoundingClientRect();
    if (caja.width <= 1 && caja.height <= 1) {
      if (nodo === el) return true;
      const estilo = win.getComputedStyle(nodo);
      if (estilo.overflow !== 'visible' || estilo.clip !== 'auto') return true;
    }
  }
  return false;
}

/** Selector corto para encontrar el elemento en el catálogo: tag#id.clase y hasta dos ancestros. */
export function selector(el) {
  const partes = [];
  let nodo = el;
  for (let i = 0; nodo && nodo.nodeType === 1 && nodo.tagName !== 'BODY' && i < 3; i += 1) {
    let parte = nodo.tagName.toLowerCase();
    if (nodo.id) {
      partes.unshift(`${parte}#${nodo.id}`);
      break;
    }
    const clases = [...nodo.classList].slice(0, 2);
    if (clases.length) parte += `.${clases.join('.')}`;
    partes.unshift(parte);
    nodo = nodo.parentElement;
  }
  return partes.join(' > ');
}

function texto(el) {
  const base = (
    el.getAttribute('aria-label') ||
    el.textContent ||
    el.getAttribute('placeholder') ||
    el.getAttribute('name') ||
    ''
  )
    .replace(/\s+/g, ' ')
    .trim();
  return base.length > 40 ? `${base.slice(0, 40)}…` : base;
}

const redondear = (numero) => Math.round(numero * 10) / 10;

/** ¿Algún ancestro (sin llegar al body) tiene scroll horizontal propio? Es scroll intencional, no desborde. */
function dentroDeScrollHorizontal(win, el) {
  for (let nodo = el.parentElement; nodo && nodo !== win.document.body; nodo = nodo.parentElement) {
    const { overflowX } = win.getComputedStyle(nodo);
    if (overflowX === 'auto' || overflowX === 'scroll') return true;
  }
  return false;
}

/**
 * Desborde horizontal (D27): el documento no scrollea de costado y ningún elemento visible sobresale por la
 * derecha del viewport, salvo dentro de un contenedor con overflow-x auto/scroll. Solo se informa el elemento
 * más externo de cada cadena que sobresale.
 */
export function medirDesborde(win) {
  const doc = win.document;
  const raiz = doc.documentElement;
  const ancho = raiz.clientWidth;
  const problemas = [];

  if (raiz.scrollWidth > ancho) {
    problemas.push({
      regla: 'desborde',
      detalle: `la página scrollea de costado: contenido de ${raiz.scrollWidth} px en un viewport de ${ancho} px`,
    });
  }

  const sobresalen = new Set();
  for (const el of doc.body.querySelectorAll('*')) {
    if (ETIQUETAS_SIN_CAJA.has(el.tagName)) continue;
    if (el.getBoundingClientRect().right <= ancho + 1) continue;
    if (!esVisible(win, el) || estaOcultoVisualmente(win, el)) continue;
    if (dentroDeScrollHorizontal(win, el)) continue;
    sobresalen.add(el);
  }
  for (const el of sobresalen) {
    if (el.parentElement && sobresalen.has(el.parentElement)) continue;
    const derecha = redondear(el.getBoundingClientRect().right);
    const rotulo = texto(el);
    problemas.push({
      regla: 'desborde',
      detalle: `${selector(el)}${rotulo ? ` («${rotulo}»)` : ''} termina en x = ${derecha} px y el viewport mide ${ancho} px`,
    });
  }
  return problemas;
}

/** Enlace dentro de un párrafo de texto corrido: excepción en línea de WCAG 2.5.8. */
function esEnlaceEnLinea(win, el) {
  if (el.tagName !== 'A' || win.getComputedStyle(el).display !== 'inline') return false;
  const parrafo = el.closest('p');
  if (!parrafo) return false;
  const copia = parrafo.cloneNode(true);
  copia.querySelectorAll('a').forEach((enlace) => enlace.remove());
  return copia.textContent.trim().length >= TEXTO_CORRIDO_MINIMO;
}

const cumple = (caja) =>
  caja.width >= LADO_MINIMO - HOLGURA && caja.height >= LADO_MINIMO - HOLGURA;

/** Caja que se toca para activar el control: la etiqueta si es una casilla o un radio, el propio control si no. */
function cajaTactil(el) {
  const esCasilla = el.tagName === 'INPUT' && (el.type === 'checkbox' || el.type === 'radio');
  const etiqueta = esCasilla ? (el.labels?.[0] ?? el.closest('label')) : null;
  const propia = el.getBoundingClientRect();
  if (!etiqueta) return { caja: propia, etiqueta: null };
  // Si el input ya mide 44 px o más, vale él; si no, vale la etiqueta, que también activa la casilla.
  return { caja: cumple(propia) ? propia : etiqueta.getBoundingClientRect(), etiqueta };
}

/**
 * Controles de 44 x 44 px o más (D27). Excepciones: enlaces en línea dentro de un párrafo de texto corrido y
 * elementos visualmente ocultos. Una casilla o un radio más chico que 44 px cuenta por su etiqueta.
 */
export function medirControles(win) {
  const problemas = [];
  for (const el of win.document.body.querySelectorAll(CONTROLES)) {
    const { caja, etiqueta } = cajaTactil(el);
    // Una casilla escondida a la vista (1 px) se mide por su etiqueta, que es lo que se toca; sin etiqueta, o
    // cualquier otro control escondido, es contenido solo para lectores de pantalla y no es un objetivo táctil.
    const medidoPorEtiqueta = Boolean(etiqueta) && esVisible(win, etiqueta);
    if (!medidoPorEtiqueta && (!esVisible(win, el) || estaOcultoVisualmente(win, el))) continue;
    if (esEnlaceEnLinea(win, el) || cumple(caja)) continue;
    const rotulo = texto(el);
    problemas.push({
      regla: 'control chico',
      detalle: `${selector(el)}${rotulo ? ` («${rotulo}»)` : ''} mide ${redondear(caja.width)} × ${redondear(caja.height)} px${etiqueta ? ' (su etiqueta)' : ''} y el mínimo es ${LADO_MINIMO} × ${LADO_MINIMO} px`,
    });
  }
  return problemas;
}

/** Una violación de axe en una línea legible: impacto, regla, qué pide y dónde. */
export function formatearAxe(violacion) {
  const nodos = violacion.nodes.slice(0, 5).map((nodo) => {
    const dato = [...nodo.any, ...nodo.all, ...nodo.none][0]?.message;
    return `${nodo.target.join(' ')}${dato ? ` (${dato})` : ''}`;
  });
  const resto = violacion.nodes.length - nodos.length;
  return {
    regla: `axe ${violacion.impact}`,
    detalle: `${violacion.id}: ${violacion.help}. En: ${nodos.join('; ')}${resto > 0 ? `; y ${resto} más` : ''}`,
  };
}

/** Espera (hasta `limite` ms) a que `condicion()` sea verdadera; devuelve si llegó a serlo. */
export function esperarHasta(condicion, limite = 15000, paso = 100) {
  return new Promise((resolver) => {
    const inicio = Date.now();
    const revisar = () => {
      if (condicion()) resolver(true);
      else if (Date.now() - inicio >= limite) resolver(false);
      else setTimeout(revisar, paso);
    };
    revisar();
  });
}

/**
 * Espera a que una página de la app (dentro del Layout) termine de dibujarse: hay un <main>, tiene su <h1>, no queda
 * ninguna región con aria-busy="true" y el contenido del <main> no cambia durante `quieto` ms. Devuelve cómo terminó:
 * 'lista', 'sin-main', 'sin-h1' (hay <main> pero nunca apareció el <h1>) o 'cargando' (el <h1> está pero una región
 * seguía ocupada al llegar al límite). En los tres últimos casos la página igual se puede medir.
 */
export function esperarPagina(win, limite = 15000, quieto = 500, paso = 100) {
  return new Promise((resolver) => {
    const inicio = Date.now();
    let huella = '';
    let desde = Date.now();
    const revisar = () => {
      const main = win.document.querySelector('main');
      const hayH1 = Boolean(main?.querySelector('h1'));
      const ocupada = Boolean(win.document.querySelector('[aria-busy="true"]'));
      const actual = main ? `${main.innerHTML.length}|${main.querySelectorAll('*').length}` : '';
      if (actual !== huella) {
        huella = actual;
        desde = Date.now();
      }
      if (hayH1 && !ocupada && Date.now() - desde >= quieto) {
        resolver('lista');
      } else if (Date.now() - inicio >= limite) {
        resolver(!main ? 'sin-main' : !hayH1 ? 'sin-h1' : 'cargando');
      } else {
        setTimeout(revisar, paso);
      }
    };
    revisar();
  });
}

/** Deja que carguen las fuentes y que el layout se acomode (dos cuadros) antes de medir. */
export function asentar(win) {
  const fuentes = win.document.fonts?.ready ?? Promise.resolve();
  const tope = new Promise((resolver) => setTimeout(resolver, 5000));
  return Promise.race([fuentes, tope]).then(
    () =>
      new Promise((resolver) =>
        win.requestAnimationFrame(() => win.requestAnimationFrame(resolver))
      )
  );
}

/**
 * Esconde las barras de scroll de la página bajo prueba: en el celular son superpuestas y no le quitan ancho
 * al contenido. Sin esto, en un navegador de escritorio un viewport de 320 px mide 305 px útiles y el chequeo
 * marcaría de más.
 */
export function ocultarBarrasDeScroll(win) {
  const estilo = win.document.createElement('style');
  estilo.textContent = 'html { scrollbar-width: none; } ::-webkit-scrollbar { display: none; }';
  win.document.head.appendChild(estilo);
}
