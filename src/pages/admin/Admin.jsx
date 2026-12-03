import { useLocation, useSearchParams } from 'react-router-dom';
import { useColectivos } from '../../api/admin.js';
import { useHabilidades } from '../../api/catalogos.js';
import { useColaboradoras } from '../../api/colaboradoras.js';
import Encabezado from '../../catalogo/Encabezado.jsx';
import { useNivelDeTitulo } from '../../catalogo/enMuestra.js';
import { leerPagina } from '../../components/Pagination/paginas.js';
import usePaginaEnRango from '../../components/Pagination/usePaginaEnRango.js';
import PersonaCard from '../../components/PersonaCard/PersonaCard.jsx';
import SectionNav from '../../layout/SectionNav.jsx';
import ErrorDePantalla from '../errores/ErrorDePantalla.jsx';
import TituloDePestana from '../errores/TituloDePestana.jsx';
import { tipoDeError } from '../errores/tipoDeError.js';
import ColectivoItem from './ColectivoItem.jsx';
import ListadoPaginado from './ListadoPaginado.jsx';
import SeccionDeHabilidades from './SeccionDeHabilidades.jsx';
import { LIMITE, SECCIONES, Seccion, leerSeccion, rutaDeSeccion } from './secciones.js';
import styles from './Admin.module.css';

const TITULO = 'Administración';

/**
 * Administración (N-404, decisión 62; /admin en docs/ux/mapa-sitio.md). Reemplaza la página provisoria. Tres
 * secciones en una sola ruta, elegidas con la navegación de secciones (`?seccion=`, secciones.js):
 *
 * - Colectivos: todos los registrados, paginados (GET /colectivos), lo último dado de alta primero.
 * - Personas registradas para colaborar: todas, paginadas (GET /colaboradoras), con la tarjeta de Buscar personas sin
 *   acciones (el perfil público y los mensajes son del colectivo).
 * - Habilidades: el alta (POST /habilidades), la lista completa (GET /habilidades, sin paginar) y el cambio de
 *   nombre de cada una (PATCH /habilidades/:id, decisión 91). No se borran ni se edita lo que abarcan.
 *
 * Sin alta de colectivos ni de personas: lo creado no tendría una cuenta que lo edite (decisión 62).
 *
 * Solo se pide la sección que se ve. GET /colectivos, GET /colaboradoras y GET /habilidades son públicos en el
 * backend: no piden sesión ni rol, así que no protegen nada. La protección de /admin es RutaPrivada (src/rutas.jsx,
 * solo ADMIN). Si igual una consulta falla con 401 o 403, por defensa, la pantalla entera se reemplaza
 * (ErrorDePantalla), como en Buscar personas; la red caída o un 5xx van en un aviso dentro de la sección y lo demás
 * sigue a la vista. De esta pantalla, los pedidos que el backend reserva a ADMIN son POST /habilidades y PATCH
 * /habilidades/:id.
 *
 * Props, solo para /catalogo y los tests: `formularioDeHabilidad` (las de FormularioDeHabilidad) y
 * `edicionDeHabilidad` (`{ id, titulo, error }`, ver SeccionDeHabilidades).
 */
export default function Admin({ formularioDeHabilidad, edicionDeHabilidad }) {
  const { pathname } = useLocation();
  const busqueda = useSearchParams();
  const seccion = leerSeccion(busqueda[0]);
  const nivelDeTarjeta = Math.min(useNivelDeTitulo(3), 4);

  const pagina = leerPagina(busqueda[0]);
  const filtros = { pagina, limite: LIMITE };
  const colectivos = useColectivos(filtros, { enabled: seccion === Seccion.COLECTIVOS });
  const personas = useColaboradoras(filtros, { enabled: seccion === Seccion.PERSONAS });
  const habilidades = useHabilidades({ enabled: seccion === Seccion.HABILIDADES });

  const paginada =
    seccion === Seccion.COLECTIVOS ? colectivos : seccion === Seccion.PERSONAS ? personas : null;
  const { corrigiendo } = usePaginaEnRango(paginada, busqueda);
  const activa = paginada ?? habilidades;

  if (activa.isError && tipoDeError(activa.error) !== 'red') {
    return <ErrorDePantalla error={activa.error} />;
  }

  const items = SECCIONES.map(({ id, texto }) => ({ texto, ruta: rutaDeSeccion(pathname, id) }));
  const { titulo } = SECCIONES.find(({ id }) => id === seccion);

  return (
    <div className={styles.pantalla}>
      <TituloDePestana titulo={TITULO} />
      <div className={styles.cabeza}>
        <Encabezado nivel={1} className={styles.titulo}>
          {TITULO}
        </Encabezado>
        <p className={styles.bajada}>
          Los colectivos y las personas registradas para colaborar, y las habilidades que se pueden
          elegir.
        </p>
      </div>

      <SectionNav
        etiqueta="Secciones de administración"
        items={items}
        rutaActual={rutaDeSeccion(pathname, seccion)}
      />

      {seccion === Seccion.COLECTIVOS && (
        <ListadoPaginado
          key={seccion}
          consulta={colectivos}
          titulo={titulo}
          singular="colectivo"
          recurso="los colectivos"
          pagina={pagina}
          corrigiendo={corrigiendo}
          vacio={{
            titulo: 'Todavía no hay colectivos registrados',
            descripcion: 'Cuando un colectivo cree su cuenta, va a aparecer acá.',
          }}
        >
          {(resultados) => (
            <ul className={styles.lista}>
              {resultados.map((colectivo) => (
                <li key={colectivo.id}>
                  <ColectivoItem colectivo={colectivo} />
                </li>
              ))}
            </ul>
          )}
        </ListadoPaginado>
      )}

      {seccion === Seccion.PERSONAS && (
        <ListadoPaginado
          key={seccion}
          consulta={personas}
          titulo={titulo}
          singular="persona"
          recurso="las personas"
          pagina={pagina}
          corrigiendo={corrigiendo}
          vacio={{
            titulo: 'Todavía no hay personas registradas para colaborar',
            descripcion: 'Cuando alguien cree su cuenta para colaborar, va a aparecer acá.',
          }}
        >
          {(resultados) => (
            <ul className={`${styles.lista} ${styles.tarjetas}`}>
              {resultados.map((persona) => (
                <li key={persona.id}>
                  <PersonaCard persona={persona} acciones={false} nivelTitulo={nivelDeTarjeta} />
                </li>
              ))}
            </ul>
          )}
        </ListadoPaginado>
      )}

      {seccion === Seccion.HABILIDADES && (
        <SeccionDeHabilidades
          consulta={habilidades}
          titulo={titulo}
          formulario={formularioDeHabilidad}
          edicion={edicionDeHabilidad}
        />
      )}
    </div>
  );
}
