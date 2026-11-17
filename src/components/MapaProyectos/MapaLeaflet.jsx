import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useRef } from 'react';
import { LIMITES_DE_ARGENTINA } from '../../lib/centroides.js';
import styles from './MapaProyectos.module.css';

/** Lo que se suma al z-index de un marcador para dejarlo sobre los otros 23 (Leaflet usa la latitud en px). */
const SOBRE_LOS_DEMAS = 10000;

/**
 * El mapa de Leaflet de MapaProyectos (N-403). Este módulo es el ÚNICO que importa Leaflet (JS y CSS) y se carga con
 * React.lazy recién cuando se elige la vista Mapa: Leaflet no entra en el bundle inicial.
 *
 * - Un marcador por provincia con proyectos, en su centroide (src/lib/centroides.js). Cada marcador es un enlace
 *   (<a href>) con la cantidad en texto visible y un nombre accesible completo («Córdoba: 3 proyectos»): se llega con
 *   Tab y se sigue con Enter, como cualquier enlace. Leaflet no le pone su propio tabindex ni role (`keyboard: false`,
 *   `interactive: false`): habría dos paradas de foco por marcador.
 * - El clic (o Enter) navega con el enrutador (`onNavegar`), sin recargar la página. Con Ctrl, Cmd, Shift o el botón
 *   del medio se deja al navegador (abrir en otra pestaña).
 * - Con «reducir movimiento» no hay animaciones de zoom, de fundido ni inercia al arrastrar. La rueda del mouse no hace
 *   zoom: al bajar por la página, el mapa no se queda con el desplazamiento.
 * - El contenedor del mapa recibe el foco (Leaflet): con las flechas se mueve y con + y - cambia el zoom. Los botones
 *   de zoom miden 44 px o más (MapaProyectos.module.css).
 * - La atribución de los teselados de OpenStreetMap queda visible abajo a la derecha (control de Leaflet).
 * - Desde 48em el mapa flota y su alto sigue al de la pantalla: un ResizeObserver le pide a Leaflet que recalcule su
 *   tamaño (invalidateSize) cada vez que el contenedor cambia.
 *
 * @param {{
 *   marcadores: { id: string, centro: [number, number], nombre: string, numero: string, texto: string,
 *                 href: string, elegida: boolean }[],
 *   onNavegar: (href: string) => void,
 * }} props
 */
export default function MapaLeaflet({ marcadores, onNavegar }) {
  const contenedor = useRef(null);
  const mapa = useRef(null);
  const capa = useRef(null);
  // El último onNavegar, sin rehacer los marcadores cuando cambia la función
  const navegar = useRef(onNavegar);
  useEffect(() => {
    navegar.current = onNavegar;
  }, [onNavegar]);

  useEffect(() => {
    const sinMovimiento = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    const instancia = L.map(contenedor.current, {
      zoomSnap: 0.5,
      minZoom: 3,
      maxZoom: 8,
      scrollWheelZoom: false,
      zoomAnimation: !sinMovimiento,
      fadeAnimation: !sinMovimiento,
      markerZoomAnimation: !sinMovimiento,
      inertia: !sinMovimiento,
      zoomControl: false,
    });
    // Los botones de zoom de Leaflet vienen en inglés («Zoom in»): se ponen con su texto en español
    L.control
      .zoom({ zoomInTitle: 'Acercar el mapa', zoomOutTitle: 'Alejar el mapa' })
      .addTo(instancia);
    instancia.fitBounds(LIMITES_DE_ARGENTINA, { animate: false });
    instancia.attributionControl.setPrefix(false);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(instancia);
    capa.current = L.layerGroup().addTo(instancia);
    mapa.current = instancia;
    // El alto del mapa sigue al de la pantalla mientras flota (MapaProyectos.module.css): si el contenedor cambia de
    // tamaño, Leaflet recalcula el suyo y pide los teselados que faltan. Sin ResizeObserver (jsdom), nada.
    const observador =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(() => instancia.invalidateSize({ animate: false }));
    observador?.observe(contenedor.current);
    return () => {
      observador?.disconnect();
      instancia.remove();
      mapa.current = null;
      capa.current = null;
    };
  }, []);

  // Los marcadores se rehacen solo si cambió lo que muestran: la lista llega como un arreglo nuevo en cada dibujo,
  // y rehacerlos en cada uno sacaría el foco del marcador que lo tiene.
  const firma = JSON.stringify(marcadores);
  useEffect(() => {
    const grupo = capa.current;
    if (!grupo) return;
    // clearLayers saca del DOM el enlace enfocado: se recuerda de qué provincia era (el href cambia con los filtros)
    // para darle el foco al marcador nuevo de esa provincia. Si la provincia ya no tiene marcador, el foco va al mapa.
    const activo = document.activeElement;
    const enfocada = contenedor.current?.contains(activo) ? activo.dataset?.provincia : undefined;
    grupo.clearLayers();
    for (const marcador of JSON.parse(firma)) {
      const enlace = enlaceDelMarcador(marcador, (href) => navegar.current(href));
      const pin = L.marker(marcador.centro, {
        icon: L.divIcon({ html: enlace, className: styles.marcadorLeaflet, iconSize: [0, 0] }),
        keyboard: false,
        interactive: false,
      }).addTo(grupo);
      // Con el mapa entero a la vista los marcadores se pisan: el que tiene el foco o el puntero pasa adelante, así
      // su contorno de foco se ve entero y el clic le llega a él (Leaflet ordena por latitud con z-index en línea).
      const alFrente = () => pin.setZIndexOffset(SOBRE_LOS_DEMAS);
      const enSuLugar = () => pin.setZIndexOffset(0);
      enlace.addEventListener('focus', alFrente);
      enlace.addEventListener('blur', enSuLugar);
      enlace.addEventListener('pointerenter', alFrente);
      enlace.addEventListener('pointerleave', () => {
        if (document.activeElement !== enlace) enSuLugar();
      });
      if (marcador.id === enfocada) enlace.focus({ preventScroll: true });
    }
    if (enfocada !== undefined && document.activeElement === document.body) {
      contenedor.current?.focus({ preventScroll: true });
    }
  }, [firma]);

  // Leaflet le da tabindex al contenedor (las flechas mueven el mapa): con role="region" y nombre, el foco dice qué es
  return (
    <div
      ref={contenedor}
      className={styles.lienzo}
      role="region"
      aria-label="Mapa de proyectos por provincia"
      data-testid="mapa-leaflet"
    />
  );
}

/** El <a> de un marcador, armado con el DOM (textContent: sin HTML interpolado). */
function enlaceDelMarcador({ id, nombre, numero, texto, href, elegida }, alNavegar) {
  const enlace = document.createElement('a');
  enlace.href = href;
  // La provincia del marcador: con ella se le devuelve el foco cuando se rehacen los marcadores
  enlace.dataset.provincia = id;
  enlace.className = [styles.marcador, elegida && styles.marcadorElegido].filter(Boolean).join(' ');
  enlace.title = `${nombre}: ${texto}`;
  if (elegida) enlace.setAttribute('aria-current', 'true');

  const antes = document.createElement('span');
  antes.className = 'visually-hidden';
  antes.textContent = `${nombre}:`;
  // El número se ve; el lector lee «3 proyectos» entero
  const visible = document.createElement('span');
  visible.textContent = numero;
  visible.setAttribute('aria-hidden', 'true');
  const completo = document.createElement('span');
  completo.className = 'visually-hidden';
  completo.textContent = texto;
  // El espacio va suelto: dentro de un span oculto, el cálculo del nombre accesible lo recorta
  enlace.append(antes, ' ', visible, completo);

  // El arrastre del mapa no empieza sobre el marcador, y el clic no le llega al mapa
  L.DomEvent.disableClickPropagation(enlace);
  enlace.addEventListener('click', (evento) => {
    if (evento.defaultPrevented || evento.button !== 0) return;
    if (evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey) return;
    evento.preventDefault();
    alNavegar(href);
  });
  return enlace;
}
