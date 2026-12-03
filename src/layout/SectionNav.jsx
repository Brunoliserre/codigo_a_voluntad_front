import { Link, useLocation, useNavigate } from 'react-router-dom';
import { numero } from '../lib/formato.js';
import useSeccionActiva from './useSeccionActiva.js';
import styles from './SectionNav.module.css';

const MAXIMO = 6;

/** El número que se ve y, oculto, lo que significa: «Postulaciones, 3 pendientes». */
function Contador({ cantidad, texto }) {
  if (!(cantidad > 0)) return null;
  return (
    <>
      <span className={styles.contador} aria-hidden="true">
        {numero(cantidad)}
      </span>
      <span className="visually-hidden">{`, ${numero(cantidad)} ${texto ?? ''}`.trimEnd()}</span>
    </>
  );
}

/**
 * Secciones de una pantalla (lineamientos, sección 3; decisiones 6 y 23). Enlaces reales con aria-current, hasta 6
 * en una fila con scroll horizontal en el celular. Dos modos:
 *
 * - `modo="rutas"` (por defecto): una ruta por sección, como Mi actividad o la gestión de un proyecto
 *   (`/mis-proyectos/:id/postulaciones`, …). Pestañas subrayadas; la actual lleva aria-current="page". «Atrás» del
 *   navegador vuelve a la sección anterior porque cada una es una ruta.
 * - `modo="anclas"`: una sola ruta con secciones por hash, como la página de proyecto (`/proyectos/:id#equipo`).
 *   En escritorio es un índice de anclas fijo arriba (todo se ve; el navegador baja hasta la sección). En el
 *   celular son pestañas: tocar una agrega una entrada al historial con el hash, así «atrás» vuelve a la anterior,
 *   y el foco queda en la pestaña. La sección abierta lleva aria-current="true". La pantalla decide qué secciones
 *   dibuja con useSeccionActiva(ids) (src/layout/useSeccionActiva.js); cada sección tiene el id de su ítem.
 *
 * Props
 * - `etiqueta` (obligatorio) nombre de la navegación para el lector de pantalla: «Secciones del proyecto».
 * - `items`    (obligatorio) `[{ texto, ruta }]` en modo rutas o `[{ texto, id }]` en modo anclas. Opcionales:
 *              `contador` (número que se ve al lado) y `textoContador` (qué cuenta, se lee: «pendientes»).
 * - `modo`     'rutas' | 'anclas'.
 * - `rutaActual` reemplaza la ruta del enrutador en modo rutas (/catalogo, tests y
 *   Administración, que marca la sección elegida con `/admin?seccion=…`).
 *
 *   <SectionNav etiqueta="Secciones de Mi actividad" items={[
 *     { texto: 'Mis postulaciones', ruta: '/mi-actividad/postulaciones' },
 *     { texto: 'Mis colaboraciones', ruta: '/mi-actividad/colaboraciones' },
 *   ]} />
 *
 *   const ids = ['perfiles', 'equipo', 'avance'];
 *   <SectionNav modo="anclas" etiqueta="Secciones del proyecto" items={[
 *     { texto: 'Perfiles', id: 'perfiles' }, { texto: 'Equipo', id: 'equipo' },
 *     { texto: 'Avance y logros', id: 'avance' },
 *   ]} />
 */
export default function SectionNav({ etiqueta, items, modo = 'rutas', rutaActual }) {
  const ubicacion = useLocation();
  const navigate = useNavigate();
  const anclas = modo === 'anclas';
  const { activa, desdeHash, unaPorVez } = useSeccionActiva(
    anclas ? items.map((item) => item.id) : []
  );

  if (import.meta.env.DEV && items.length > MAXIMO) {
    console.warn(`SectionNav: ${items.length} secciones; el máximo es ${MAXIMO}.`);
  }

  const ruta = rutaActual ?? ubicacion.pathname;
  const pestanas = !anclas || unaPorVez;

  function alElegirAncla(evento, id) {
    // En escritorio el ancla común alcanza: el navegador baja hasta la sección y guarda el hash en el historial.
    if (!unaPorVez || evento.button !== 0 || evento.metaKey || evento.ctrlKey || evento.shiftKey) {
      return;
    }
    evento.preventDefault();
    if (ubicacion.hash === `#${id}`) return;
    navigate({ pathname: ubicacion.pathname, search: ubicacion.search, hash: `#${id}` });
  }

  return (
    <nav
      aria-label={etiqueta}
      className={`${styles.nav} ${pestanas ? styles.pestanas : styles.indice}`}
    >
      <ul className={styles.lista}>
        {items.map((item) => {
          const contenido = (
            <>
              <span>{item.texto}</span>
              <Contador cantidad={item.contador} texto={item.textoContador} />
            </>
          );
          if (anclas) {
            const actual = item.id === activa && (unaPorVez || desdeHash);
            return (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  className={styles.enlace}
                  aria-current={actual ? 'true' : undefined}
                  onClick={(evento) => alElegirAncla(evento, item.id)}
                >
                  {contenido}
                </a>
              </li>
            );
          }
          return (
            <li key={item.ruta}>
              <Link
                to={item.ruta}
                className={styles.enlace}
                aria-current={ruta === item.ruta ? 'page' : undefined}
              >
                {contenido}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
