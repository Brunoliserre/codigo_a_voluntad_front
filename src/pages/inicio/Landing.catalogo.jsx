import { claves } from '../../api/claves.js';
import { consultaDeProyectos } from '../../api/proyectos.js';
import {
  errorDeMuestra,
  ponerCargando,
  ponerDatos,
  ponerError,
} from '../../catalogo/estadosDeConsulta.js';
import MuestraDePantalla from '../../catalogo/MuestraDePantalla.jsx';
import { Rol } from '../../lib/enums.js';
import { db } from '../../mocks/estado.js';
import { usuarios } from '../../mocks/fixtures/usuarios.js';
import { filtrarProyectos } from '../../mocks/handlers/proyectos.js';
import { ordenar, paginar } from '../../mocks/respuestas.js';
import { proyectoDTO } from '../../mocks/serializadores.js';
import { FILTROS_DE_DESTACADOS, LIMITE_DE_DESTACADOS } from './destacados.js';
import Landing from './Landing.jsx';

/*
 * Vista de estados de la portada (D19, N-108, lineamientos sección 4): una variante por estado, cada una dentro de
 * <MuestraDePantalla> (src/catalogo/MuestraDePantalla.jsx): su router, su sesión y su caché de consultas propios.
 *
 * CÓMO SE ARMA EL ESTADO: con la caché precargada y sin red (`red={false}`), no con handlers de MSW. /catalogo
 * dibuja TODAS las variantes de una entrada en la misma página y a la vez; los handlers de MSW son globales al
 * worker, así que un escenario («GET /api/proyectos nunca responde») le cambiaría la respuesta a las demás
 * variantes. Con una caché propia por variante cada una es independiente y no depende del orden en que se abran:
 *   · con datos y vacío: la caché ya tiene la respuesta, armada con los fixtures y los mismos serializadores y
 *     filtros que usan los handlers de MSW (contrato final), y con las mismas claves que usan los hooks de src/api;
 *   · cargando: ponerCargando, la respuesta no llega nunca;
 *   · error de red, 403 y 404: la consulta queda en estado de error con un ErrorDeApi real (errorDeMuestra).
 * Ninguna variante hace pedidos al abrirse. Si se toca «Reintentar», ese pedido sí sale, contra el worker de MSW
 * que /catalogo ya tiene activo, y responde con los datos de base: así se ve el paso de error a datos.
 */

const DESTACADOS = consultaDeProyectos(FILTROS_DE_DESTACADOS);
const SOLO_EL_TOTAL = consultaDeProyectos({ limite: 1 });
const claveDeDestacados = claves.proyectos.listado(DESTACADOS);
const claveDelTotalDeProyectos = claves.proyectos.listado(SOLO_EL_TOTAL);
const claveDelTotalDePersonas = claves.colaboradoras.total();

// Lo que respondería GET /proyectos con el filtro de los destacados, o con limite=1 para el total
const destacados = () =>
  paginar(
    ordenar(filtrarProyectos(db.proyectos, { aceptaPostulaciones: true }), DESTACADOS.orden).map(
      proyectoDTO
    ),
    { pagina: 1, limite: LIMITE_DE_DESTACADOS }
  );
const sobreDeTotal = (lista) => paginar(lista, { pagina: 1, limite: 1 });

const CLAVES = [claveDeDestacados, claveDelTotalDeProyectos, claveDelTotalDePersonas];

const ESCENARIOS = {
  conDatos(client) {
    ponerDatos(client, claveDeDestacados, destacados());
    ponerDatos(client, claveDelTotalDeProyectos, sobreDeTotal(db.proyectos.map(proyectoDTO)));
    ponerDatos(client, claveDelTotalDePersonas, sobreDeTotal(db.colaboradoras));
  },
  // Sin búsquedas abiertas, pero con la plataforma en marcha: las cifras siguen siendo reales
  sinBusquedasAbiertas(client) {
    ponerDatos(client, claveDeDestacados, paginar([], { pagina: 1, limite: LIMITE_DE_DESTACADOS }));
    ponerDatos(client, claveDelTotalDeProyectos, sobreDeTotal(db.proyectos.map(proyectoDTO)));
    ponerDatos(client, claveDelTotalDePersonas, sobreDeTotal(db.colaboradoras));
  },
  // La plataforma recién estrenada: ni proyectos ni personas, y las cifras dicen cero
  plataformaVacia(client) {
    ponerDatos(client, claveDeDestacados, paginar([], { pagina: 1, limite: LIMITE_DE_DESTACADOS }));
    ponerDatos(client, claveDelTotalDeProyectos, sobreDeTotal([]));
    ponerDatos(client, claveDelTotalDePersonas, sobreDeTotal([]));
  },
  cargando(client) {
    for (const clave of CLAVES) ponerCargando(client, clave);
  },
  errorDeRed(client) {
    for (const clave of CLAVES) ponerError(client, clave, errorDeMuestra.red());
  },
  sinPermiso(client) {
    for (const clave of CLAVES) ponerError(client, clave, errorDeMuestra.sinPermiso());
  },
  noExiste(client) {
    for (const clave of CLAVES) ponerError(client, clave, errorDeMuestra.noEncontrado());
  },
  // Falla solo la cifra de personas: la de proyectos y los destacados se ven
  falloUnaCifra(client) {
    ponerDatos(client, claveDeDestacados, destacados());
    ponerDatos(client, claveDelTotalDeProyectos, sobreDeTotal(db.proyectos.map(proyectoDTO)));
    ponerError(client, claveDelTotalDePersonas, errorDeMuestra.red());
  },
};

const sesionDe = (rol, nombre) => ({ ...usuarios.find((u) => u.rol === rol), nombre });

/** La portada en un escenario, tal como va en la app (ruta «/»): sin props de muestra. */
function Muestra({ escenario, usuario = null }) {
  return (
    <MuestraDePantalla ruta="/" usuario={usuario} red={false} preparar={ESCENARIOS[escenario]}>
      <Landing />
    </MuestraDePantalla>
  );
}

export default {
  titulo: 'Portada',
  grupo: 'Pantallas',
  descripcion:
    'Ruta «/» (N-201): buscador, cifras de la plataforma al día de hoy, accesos por rol y proyectos destacados. Una variante por estado; cada una tiene su propia caché de consultas y no hace pedidos.',
  variantes: [
    {
      nombre: 'Con datos',
      descripcion:
        'Sin sesión. Las cifras salen del total de GET /proyectos y GET /colaboradoras; los destacados son los activos que reciben postulaciones, los más recientes primero (hasta 3).',
      render: () => <Muestra escenario="conDatos" />,
    },
    {
      nombre: 'Con sesión de persona colaboradora',
      descripcion:
        'El acceso por rol es uno solo y lleva a Mi actividad / Postulaciones (D28). El buscador no dice que no hace falta cuenta.',
      render: () => <Muestra escenario="conDatos" usuario={sesionDe(Rol.COLABORADORA, 'anadev')} />,
    },
    {
      nombre: 'Con sesión de colectivo',
      descripcion: 'El acceso por rol lleva a Mis proyectos (D28).',
      render: () => (
        <Muestra escenario="conDatos" usuario={sesionDe(Rol.COLECTIVO, 'Comedor Alegre')} />
      ),
    },
    {
      nombre: 'Vacío',
      descripcion:
        'Ningún proyecto recibe postulaciones: el vacío invita a mirar todos. Las cifras siguen siendo las reales.',
      render: () => <Muestra escenario="sinBusquedasAbiertas" />,
    },
    {
      nombre: 'Plataforma sin datos',
      descripcion:
        'Sin proyectos ni personas registradas: las cifras dicen cero, que también es un dato.',
      render: () => <Muestra escenario="plataformaVacia" />,
    },
    {
      nombre: 'Cargando',
      descripcion:
        'Esqueleto en las cifras y en las tarjetas (aparece si la espera pasa de 300 ms). El título y el buscador ya están.',
      render: () => <Muestra escenario="cargando" />,
    },
    {
      nombre: 'Error de red',
      descripcion:
        'Un aviso por sección, con «Reintentar». El resto de la portada sigue entera. «Reintentar» sale a la red y responde con los datos de base.',
      render: () => <Muestra escenario="errorDeRed" />,
    },
    {
      nombre: 'Sin permiso (403)',
      descripcion: 'Si la API responde 403, el aviso dice la frase del error, no el número.',
      render: () => <Muestra escenario="sinPermiso" />,
    },
    {
      nombre: 'No existe (404)',
      descripcion: 'Si la API responde 404, el aviso dice la frase del error, no el número.',
      render: () => <Muestra escenario="noExiste" />,
    },
    {
      nombre: 'Falla una sola cifra',
      descripcion:
        'La cifra de proyectos y los destacados se ven; el aviso dice que falta una cifra y deja reintentar.',
      render: () => <Muestra escenario="falloUnaCifra" />,
    },
  ],
};
