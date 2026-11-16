import { claves } from '../../api/claves.js';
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
import { ID } from '../../mocks/fixtures/index.js';
import { paginar } from '../../mocks/respuestas.js';
import { proyectoDTO } from '../../mocks/serializadores.js';
import MyProjects from './MyProjects.jsx';
import { LIMITE, filtrosParaLaApi, leerFiltros } from './filtrosDeMisProyectos.js';

/*
 * Vista de estados de Mis proyectos (ficha bruno-mis-proyectos.md, N-108). Cada variante es la pantalla real dentro de
 * <MuestraDePantalla>, con su propia URL, su propia caché precargada SIN RED y la sesión del Comedor Alegre: en
 * /catalogo todas las variantes se dibujan a la vez y piden lo mismo, así que un handler por variante se pisaría con
 * los de las demás. Si en una variante se cambia el estado o el orden, esa consulta nueva no está precargada y la
 * responde MSW con los fixtures.
 *
 * Los proyectos salen de los fixtures pasados por el mismo serializador que usan los handlers de MSW, con el campo
 * `pendientes` que el backend trae para el colectivo dueño. La clave es la misma cuenta que hace la pantalla.
 */

const COLECTIVO_ID = sesionColectivo.colectivoId;
const filtrosDe = (ruta) => leerFiltros(new URL(ruta, 'http://catalogo').searchParams);

/** La clave exacta que pide la pantalla para esa URL. */
const claveDeLaLista = (ruta) =>
  claves.proyectos.deColectivo(
    COLECTIVO_ID,
    consultaDeProyectos(filtrosParaLaApi(filtrosDe(ruta)))
  );

const proyecto = (id, pendientes) => ({
  ...proyectoDTO(db.proyectos.find((p) => p.id === id)),
  pendientes,
});

// Uno con pendientes, uno con una sola, uno sin y uno finalizado: cada texto de la tarjeta
const PROPIOS = [
  proyecto(ID.proyecto.turnos, 3),
  proyecto(ID.proyecto.mapaHuertas, 1),
  proyecto(ID.proyecto.feriaVendimia, 0),
  proyecto(ID.proyecto.portalCooperativas, 0),
];
const VEINTICINCO = enCantidad(PROPIOS, 25);

/**
 * La función `preparar` de una variante. Opciones:
 * - `lista`: los proyectos de la respuesta (por defecto, los propios de arriba).
 * - `paginas`: otras URL de la misma lista que también se precargan (la que la pantalla pide al corregir la página).
 * - `listaCargando` o `listaConError`: en lugar de la lista.
 */
function precargar(ruta, { lista = PROPIOS, paginas = [], listaCargando, listaConError } = {}) {
  return (client) => {
    if (listaCargando) return ponerCargando(client, claveDeLaLista(ruta));
    if (listaConError) return ponerError(client, claveDeLaLista(ruta), listaConError);
    for (const otra of [ruta, ...paginas]) {
      const sobre = paginar(lista, { pagina: filtrosDe(otra).pagina, limite: LIMITE });
      ponerDatos(client, claveDeLaLista(otra), sobre);
    }
  };
}

function Estado({ url, ...opciones }) {
  return (
    <MuestraDePantalla ruta={url} usuario={sesionColectivo} preparar={precargar(url, opciones)}>
      <MyProjects />
    </MuestraDePantalla>
  );
}

export default {
  titulo: 'Mis proyectos',
  grupo: 'Pantallas',
  descripcion:
    'Pantalla de /mis-proyectos (ficha de Bruno) en cada estado, con la sesión del Comedor Alegre. El estado, el orden y la página van en la URL de cada muestra; si cambiás uno, la muestra pide los datos a MSW.',
  variantes: [
    {
      nombre: 'Con datos',
      descripcion:
        'Cuatro proyectos con «3 postulaciones pendientes», «1 postulación pendiente» y «Sin pendientes», más un finalizado.',
      render: () => <Estado url="/mis-proyectos" />,
    },
    {
      nombre: 'Con el estado y el orden en la URL',
      descripcion: '?estado=ACTIVO&orden=avance: el chip y el desplegable de orden leen la URL.',
      render: () => (
        <Estado
          url="/mis-proyectos?estado=ACTIVO&orden=avance"
          lista={PROPIOS.filter((p) => p.estado === 'ACTIVO')}
        />
      ),
    },
    {
      nombre: 'Varias páginas',
      descripcion: '25 proyectos, página 2 de 3: contador de tramo y paginador.',
      render: () => (
        <Estado
          url="/mis-proyectos?pagina=2"
          lista={VEINTICINCO}
          paginas={['/mis-proyectos?pagina=1', '/mis-proyectos?pagina=3']}
        />
      ),
    },
    {
      nombre: 'Más allá de la última página',
      descripcion:
        '?pagina=9 con 3 páginas: se muestra la última y la URL de la muestra pasa a ?pagina=3 (con replace).',
      render: () => (
        <Estado
          url="/mis-proyectos?pagina=9"
          lista={VEINTICINCO}
          paginas={['/mis-proyectos?pagina=3']}
        />
      ),
    },
    {
      nombre: 'Sin proyectos publicados',
      descripcion: 'Vacío sin filtros: invita a publicar el primero.',
      render: () => <Estado url="/mis-proyectos" lista={[]} />,
    },
    {
      nombre: 'Sin proyectos con ese estado',
      descripcion:
        'Vacío con un filtro: «No tenés proyectos finalizados» y un camino para verlos todos.',
      render: () => <Estado url="/mis-proyectos?estado=FINALIZADO" lista={[]} />,
    },
    {
      nombre: 'Cargando',
      descripcion:
        'La respuesta no llega: esqueleto después de 300 ms, con el título y los filtros a la vista.',
      render: () => <Estado url="/mis-proyectos" listaCargando />,
    },
    {
      nombre: 'Error de red',
      descripcion: 'Aviso con la frase de la red y «Reintentar» (pide a MSW). Los filtros siguen.',
      render: () => <Estado url="/mis-proyectos" listaConError={errorDeMuestra.red()} />,
    },
    {
      nombre: 'Error del servidor',
      descripcion: 'Un 5xx también va en el aviso con «Reintentar».',
      render: () => <Estado url="/mis-proyectos" listaConError={errorDeMuestra.delServidor()} />,
    },
    {
      nombre: 'Sin permiso (403)',
      descripcion: 'La página de sin permiso en lugar de la pantalla.',
      render: () => <Estado url="/mis-proyectos" listaConError={errorDeMuestra.sinPermiso()} />,
    },
    {
      nombre: 'No existe (404)',
      descripcion: 'La página de no existe, con Explorar e Inicio.',
      render: () => <Estado url="/mis-proyectos" listaConError={errorDeMuestra.noEncontrado()} />,
    },
  ],
};
