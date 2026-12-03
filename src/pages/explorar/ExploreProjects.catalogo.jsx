import { claves } from '../../api/claves.js';
import { consultaDeProyectos } from '../../api/proyectos.js';
import MuestraDePantalla from '../../catalogo/MuestraDePantalla.jsx';
import {
  errorDeMuestra,
  ponerCargando,
  ponerDatos,
  ponerError,
} from '../../catalogo/estadosDeConsulta.js';
import { precargarCantidades } from '../../components/MapaProyectos/cantidadesDeMuestra.js';
import { Rol } from '../../lib/enums.js';
import { enCantidad } from '../../mocks/escenarios.js';
import { db } from '../../mocks/estado.js';
import { usuarios } from '../../mocks/fixtures/index.js';
import { filtrarProyectos } from '../../mocks/handlers/proyectos.js';
import { ordenar, paginar } from '../../mocks/respuestas.js';
import {
  colaboradoraDTO,
  habilidadDTO,
  provinciaDTO,
  proyectoDTO,
} from '../../mocks/serializadores.js';
import ExploreProjects from './ExploreProjects.jsx';
import { LIMITE, VISTAS, filtrosParaLaApi, leerFiltros } from './filtrosDeExplorar.js';

/*
 * Vista de estados de Explorar (N-202, N-108). Cada variante es la pantalla real dentro de <MuestraDePantalla>, con
 * su propia URL y su propia caché precargada SIN RED: en /catalogo todas las variantes se dibujan a la vez y piden lo
 * mismo (GET /api/proyectos), así que un handler por variante se pisaría con los de las demás. Si en una variante se
 * cambia un filtro, esa consulta nueva no está precargada y la responde MSW con los fixtures.
 *
 * Los datos salen de los fixtures pasados por los mismos serializadores y filtros que usan los handlers de MSW, y la
 * clave es la misma cuenta que hace la pantalla: tienen la forma exacta del contrato.
 */

const habilidades = () => db.habilidades.map(habilidadDTO);
// Cada variante escribe `vista` en su URL: sin ella, la pantalla abriría en la vista del ancho de la ventana
// (decisión 74) y la caché precargada, armada sin saber el ancho, no sería la que pide.
const filtrosDe = (ruta) => leerFiltros(new URL(ruta, 'http://catalogo').searchParams);

/** La clave exacta que pide la pantalla para esa URL. */
function claveDeLaLista(ruta) {
  const codigos = habilidades().map((h) => h.codigo);
  return claves.proyectos.listado(consultaDeProyectos(filtrosParaLaApi(filtrosDe(ruta), codigos)));
}

/** Los proyectos de los fixtures que responderían a esa URL, filtrados y ordenados como el handler de MSW. */
function proyectosDe(ruta) {
  const filtros = filtrosDe(ruta);
  const consulta = {
    q: filtros.q.trim() || undefined,
    habilidades: filtros.habilidades.length > 0 ? filtros.habilidades : undefined,
    estado: filtros.estado ?? undefined,
    aceptaPostulaciones: filtros.aceptaPostulaciones || undefined,
    provincia: filtros.provincia ?? undefined,
  };
  return ordenar(filtrarProyectos(db.proyectos, consulta), filtros.orden).map(proyectoDTO);
}

/**
 * La función `preparar` de una variante. Opciones:
 * - `lista`: los proyectos de la respuesta (por defecto, los de los fixtures que corresponden a la URL).
 * - `paginas`: otras URL de la misma lista que también se precargan (la que la pantalla pide al corregir la página).
 * - `listaCargando` o `listaConError`: en lugar de la lista.
 * - `opcionesConError`: las habilidades fallan (los chips de habilidades no se dibujan).
 * - `mapa`: también las cantidades por provincia de la vista Mapa (N-403), con los filtros de la URL.
 * - `usuario`: con una colaboradora, también su perfil (el atajo «Marcar mis habilidades» del chip).
 */
function precargar(
  ruta,
  { lista, paginas = [], listaCargando, listaConError, opcionesConError, mapa, usuario }
) {
  return (client) => {
    const persona = db.colaboradoras.find((c) => c.id === usuario?.colaboradoraId);
    if (persona)
      ponerDatos(client, claves.colaboradoras.detalle(persona.id), colaboradoraDTO(persona));
    if (opcionesConError) ponerError(client, claves.catalogos.habilidades(), errorDeMuestra.red());
    else ponerDatos(client, claves.catalogos.habilidades(), habilidades());
    ponerDatos(client, claves.catalogos.provincias(), db.provincias.map(provinciaDTO));
    if (mapa) {
      const codigos = habilidades().map((h) => h.codigo);
      precargarCantidades(client, filtrosParaLaApi(filtrosDe(ruta), codigos));
    }

    if (listaCargando) return ponerCargando(client, claveDeLaLista(ruta));
    if (listaConError) return ponerError(client, claveDeLaLista(ruta), listaConError);
    const proyectos = lista ?? proyectosDe(ruta);
    for (const otra of [ruta, ...paginas]) {
      // En la vista Mapa la pantalla pide solo el total (limite=1): el sobre tiene la forma de esa respuesta
      const limite = filtrosDe(otra).vista === VISTAS.MAPA ? 1 : LIMITE;
      const sobre = paginar(proyectos, { pagina: filtrosDe(otra).pagina, limite });
      ponerDatos(client, claveDeLaLista(otra), sobre);
    }
  };
}

function Estado({ url, usuario, ...opciones }) {
  return (
    <MuestraDePantalla
      ruta={url}
      usuario={usuario}
      preparar={precargar(url, { ...opciones, usuario })}
    >
      <ExploreProjects />
    </MuestraDePantalla>
  );
}

const TREINTA = enCantidad(db.proyectos.map(proyectoDTO), 30);
const colaboradora = usuarios.find((usuario) => usuario.rol === Rol.COLABORADORA);

export default {
  titulo: 'Explorar proyectos',
  grupo: 'Pantallas',
  descripcion:
    'Pantalla de /proyectos (N-202) en cada estado. Sin ?vista abre en la lista en el celular y en el mapa desde 48em (decisión 74); cada muestra la escribe en su URL (?vista=mapa o ?vista=lista) para verse igual en cualquier ancho. Filtros, orden, página y vista van en la URL de cada muestra; si cambiás un filtro, la muestra pide los datos a MSW.',
  variantes: [
    {
      nombre: 'Vista de mapa',
      descripcion:
        'La vista con la que abre Explorar desde 48em (sin ?vista; decisiones 65 y 74), acá con ?vista=mapa&aceptaPostulaciones=true para verla en cualquier ancho: un marcador por provincia con su cantidad (Leaflet se pide aparte) y la lista equivalente (en el celular, antes que el mapa). «Mapa» va primero en «Forma de ver los resultados». El contador dice «Proyectos en N provincias». Sin orden ni paginador.',
      render: () => <Estado url="/proyectos?vista=mapa&aceptaPostulaciones=true" mapa />,
    },
    {
      nombre: 'Con datos',
      descripcion:
        'La vista Lista (?vista=lista; sin ?vista, la del celular) con los proyectos de los fixtures, sin filtros: «Mostrando 1 a 8 de 8 proyectos». Los chips se parten en líneas a cualquier ancho, sin deslizarse.',
      render: () => <Estado url="/proyectos?vista=lista" />,
    },
    {
      nombre: 'Con filtros en la URL',
      descripcion:
        '?provincia=14&aceptaPostulaciones=true&vista=lista (el destino de Córdoba en el mapa): el chip y la casilla leen la URL. Córdoba incluye a los colectivos de alcance nacional.',
      render: () => <Estado url="/proyectos?provincia=14&aceptaPostulaciones=true&vista=lista" />,
    },
    {
      nombre: 'Con sesión de colaboradora',
      descripcion:
        'Abrí «Habilidades»: arriba de las opciones, «Marcar mis habilidades (3)» marca exactamente las del perfil (se aplica y queda en la URL); con todas marcadas dice «Quitar mis habilidades (3)». La ayuda aclara que alcanza con que el proyecto pida una.',
      render: () => <Estado url="/proyectos?vista=lista" usuario={colaboradora} />,
    },
    {
      nombre: 'Varias páginas',
      descripcion: '30 proyectos, página 2 de 3: contador de tramo y paginador.',
      render: () => (
        <Estado
          url="/proyectos?vista=lista&pagina=2"
          lista={TREINTA}
          paginas={['/proyectos?vista=lista&pagina=1', '/proyectos?vista=lista&pagina=3']}
        />
      ),
    },
    {
      nombre: 'Más allá de la última página',
      descripcion:
        '?vista=lista&pagina=9 con 3 páginas: se muestra la última y la URL de la muestra pasa a ?pagina=3 (con replace).',
      render: () => (
        <Estado
          url="/proyectos?vista=lista&pagina=9"
          lista={TREINTA}
          paginas={['/proyectos?vista=lista&pagina=3']}
        />
      ),
    },
    {
      nombre: 'Sin resultados con filtros',
      descripcion: 'Vacío con un camino: quitar la búsqueda y los filtros.',
      render: () => <Estado url="/proyectos?vista=lista&q=planetario&estado=PAUSADO" lista={[]} />,
    },
    {
      nombre: 'Sin proyectos publicados',
      descripcion: 'Vacío sin filtros. Sin sesión invita a sumar un colectivo.',
      render: () => <Estado url="/proyectos?vista=lista" lista={[]} />,
    },
    {
      nombre: 'Sin proyectos publicados, con sesión',
      descripcion: 'Con sesión no se ofrece crear otra cuenta.',
      render: () => <Estado url="/proyectos?vista=lista" lista={[]} usuario={colaboradora} />,
    },
    {
      nombre: 'Cargando',
      descripcion:
        'La respuesta no llega: esqueleto después de 300 ms, con el título y los filtros a la vista.',
      render: () => <Estado url="/proyectos?vista=lista" listaCargando />,
    },
    {
      nombre: 'Error de red',
      descripcion: 'Banner con la frase de la red y «Reintentar» (pide a MSW). Los filtros siguen.',
      render: () => (
        <Estado url="/proyectos?vista=lista&estado=ACTIVO" listaConError={errorDeMuestra.red()} />
      ),
    },
    {
      nombre: 'Sin permiso (403)',
      descripcion: 'ErrorPage de sin permiso en lugar de la pantalla.',
      render: () => (
        <Estado url="/proyectos?vista=mapa" listaConError={errorDeMuestra.sinPermiso()} />
      ),
    },
    {
      nombre: 'No existe (404)',
      descripcion: 'ErrorPage de no existe, con Explorar e Inicio.',
      render: () => (
        <Estado url="/proyectos?vista=mapa" listaConError={errorDeMuestra.noEncontrado()} />
      ),
    },
    {
      nombre: 'Opciones de filtros sin cargar',
      descripcion:
        'Fallan las habilidades: la lista sigue, el chip de habilidades no se dibuja y un aviso ofrece reintentar.',
      render: () => <Estado url="/proyectos?vista=lista" opcionesConError />,
    },
  ],
};
