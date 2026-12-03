import { claves } from '../../api/claves.js';
import { consultaDeColaboradoras } from '../../api/colaboradoras.js';
import { consultaDeProyectos } from '../../api/proyectos.js';
import MuestraDePantalla from '../../catalogo/MuestraDePantalla.jsx';
import {
  errorDeMuestra,
  ponerCargando,
  ponerDatos,
  ponerError,
} from '../../catalogo/estadosDeConsulta.js';
import { sesionColectivo } from '../../layout/muestras.js';
import { enCantidad } from '../../mocks/escenarios.js';
import { db } from '../../mocks/estado.js';
import { paginar } from '../../mocks/respuestas.js';
import { colaboradoraDTO, habilidadDTO, proyectoDTO } from '../../mocks/serializadores.js';
import SearchCollaborators from './SearchCollaborators.jsx';
import {
  FILTROS_PROYECTOS_ACTIVOS,
  LIMITE,
  filtrosParaLaApi,
  leerFiltros,
} from './filtrosDeBuscarPersonas.js';

/*
 * Vista de estados de Buscar personas (ficha bruno-buscar-colaboradoras.md, N-108). Como Explorar y Mis proyectos:
 * cada variante es la pantalla real dentro de <MuestraDePantalla>, con su propia URL, su caché precargada SIN RED y
 * la sesión del Comedor Alegre. Si en una variante se cambia un filtro, esa consulta nueva la responde MSW.
 *
 * Los datos salen de los fixtures pasados por los mismos serializadores que usan los handlers de MSW, y las claves
 * son la misma cuenta que hace la pantalla.
 */

const COLECTIVO_ID = sesionColectivo.colectivoId;
const habilidades = () => db.habilidades.map(habilidadDTO);
const filtrosDe = (ruta) => leerFiltros(new URL(ruta, 'http://catalogo').searchParams);

/** La clave exacta que pide la pantalla para esa URL. */
function claveDeLaLista(ruta) {
  const codigos = habilidades().map((h) => h.codigo);
  return claves.colaboradoras.listado(
    consultaDeColaboradoras(filtrosParaLaApi(filtrosDe(ruta), codigos))
  );
}

const claveDeProyectosActivos = () =>
  claves.proyectos.deColectivo(COLECTIVO_ID, consultaDeProyectos(FILTROS_PROYECTOS_ACTIVOS));

/** Las personas de los fixtures con alguna de las habilidades de la URL y su ?aceptaMensajes, como el handler de MSW. */
function personasDe(ruta) {
  const { habilidades: pedidas, aceptaMensajes } = filtrosDe(ruta);
  return db.colaboradoras
    .map(colaboradoraDTO)
    .filter(
      (persona) =>
        (pedidas.length === 0 || persona.habilidades.some((h) => pedidas.includes(h.codigo))) &&
        (aceptaMensajes === null || persona.aceptaMensajesInternos === aceptaMensajes)
    );
}

const proyectosActivos = () =>
  db.proyectos
    .filter((p) => p.colectivoId === COLECTIVO_ID && p.estado === 'ACTIVO')
    .map(proyectoDTO);

/**
 * La función `preparar` de una variante. Opciones:
 * - `lista`: las personas de la respuesta (por defecto, las de los fixtures que corresponden a la URL).
 * - `paginas`: otras URL de la misma lista que también se precargan.
 * - `listaCargando` o `listaConError`: en lugar de la lista.
 * - `opcionesConError`: las habilidades fallan (el chip no se dibuja).
 * - `sinProyectoActivo`: el colectivo no tiene proyectos activos.
 */
function precargar(
  ruta,
  { lista, paginas = [], listaCargando, listaConError, opcionesConError, sinProyectoActivo }
) {
  return (client) => {
    if (opcionesConError) ponerError(client, claves.catalogos.habilidades(), errorDeMuestra.red());
    else ponerDatos(client, claves.catalogos.habilidades(), habilidades());
    ponerDatos(
      client,
      claveDeProyectosActivos(),
      paginar(sinProyectoActivo ? [] : proyectosActivos(), FILTROS_PROYECTOS_ACTIVOS)
    );

    if (listaCargando) return ponerCargando(client, claveDeLaLista(ruta));
    if (listaConError) return ponerError(client, claveDeLaLista(ruta), listaConError);
    const personas = lista ?? personasDe(ruta);
    for (const otra of [ruta, ...paginas]) {
      ponerDatos(
        client,
        claveDeLaLista(otra),
        paginar(personas, { pagina: filtrosDe(otra).pagina, limite: LIMITE })
      );
    }
  };
}

function Estado({ url, ...opciones }) {
  return (
    <MuestraDePantalla ruta={url} usuario={sesionColectivo} preparar={precargar(url, opciones)}>
      <SearchCollaborators />
    </MuestraDePantalla>
  );
}

const VEINTICINCO = enCantidad(db.colaboradoras.map(colaboradoraDTO), 25);

export default {
  titulo: 'Buscar personas',
  grupo: 'Pantallas',
  descripcion:
    'Pantalla de /colaboradoras (N-115) en cada estado. La búsqueda, las habilidades, el filtro de mensajes y la página van en la URL de cada muestra; si cambiás un filtro, la muestra pide los datos a MSW.',
  variantes: [
    {
      nombre: 'Con datos',
      descripcion: 'Las personas de los fixtures, sin filtros.',
      render: () => <Estado url="/colaboradoras" />,
    },
    {
      nombre: 'Con una habilidad en la URL',
      descripcion:
        '?habilidad=desarrollo_web_con_react: el chip lee la URL y aparece «Limpiar filtros».',
      render: () => <Estado url="/colaboradoras?habilidad=desarrollo_web_con_react" />,
    },
    {
      nombre: 'Solo las que no reciben mensajes',
      descripcion:
        '?aceptaMensajes=false (decisión 90): el chip «Mensajes» dice «No reciben mensajes», cada tarjeta lleva su nota y «Enviar mensaje» inactivo, y aparece «Limpiar filtros». Con ?aceptaMensajes=true, solo las que pueden recibirlos.',
      render: () => <Estado url="/colaboradoras?aceptaMensajes=false" />,
    },
    {
      nombre: 'Varias páginas',
      descripcion: '25 personas, página 2 de 3: contador de tramo y paginador.',
      render: () => (
        <Estado
          url="/colaboradoras?pagina=2"
          lista={VEINTICINCO}
          paginas={['/colaboradoras?pagina=1', '/colaboradoras?pagina=3']}
        />
      ),
    },
    {
      nombre: 'Sin proyecto activo',
      descripcion:
        'Un único Banner arriba de la búsqueda, con «Nuevo proyecto». Cada «Enviar mensaje» queda inactivo y lo enlaza.',
      render: () => <Estado url="/colaboradoras" sinProyectoActivo />,
    },
    {
      nombre: 'Sin resultados con filtros',
      descripcion: 'Vacío con un camino: «Limpiar filtros».',
      render: () => <Estado url="/colaboradoras?q=planetario" lista={[]} />,
    },
    {
      nombre: 'Sin personas registradas',
      descripcion: 'Vacío sin filtros y sin acción.',
      render: () => <Estado url="/colaboradoras" lista={[]} />,
    },
    {
      nombre: 'Cargando',
      descripcion: 'Esqueleto de 4 tarjetas; el contador dice «Buscando…».',
      render: () => <Estado url="/colaboradoras" listaCargando />,
    },
    {
      nombre: 'Error de red',
      descripcion: 'Banner con la frase de la red y «Reintentar». La búsqueda sigue a la vista.',
      render: () => <Estado url="/colaboradoras" listaConError={errorDeMuestra.red()} />,
    },
    {
      nombre: 'Habilidades sin cargar',
      descripcion:
        'Fallan solo las habilidades: no hay chip, un aviso chico ofrece reintentar y la búsqueda por texto sigue andando.',
      render: () => <Estado url="/colaboradoras" opcionesConError />,
    },
  ],
};
