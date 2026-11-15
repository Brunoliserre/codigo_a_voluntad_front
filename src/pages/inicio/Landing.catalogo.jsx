import { useState } from 'react';
import ProveedorDeConsultas from '../../api/ProveedorDeConsultas.jsx';
import { claves } from '../../api/claves.js';
import { ErrorDeApi } from '../../api/cliente.js';
import { consultaDeProyectos } from '../../api/proyectos.js';
import { crearQueryClient } from '../../api/queryClient.js';
import { Rol } from '../../lib/enums.js';
import { CodigoDeError, FRASES, fraseDeError } from '../../lib/errores.js';
import { db } from '../../mocks/estado.js';
import { usuarios } from '../../mocks/fixtures/usuarios.js';
import { filtrarProyectos } from '../../mocks/handlers/proyectos.js';
import { ordenar, paginar } from '../../mocks/respuestas.js';
import { proyectoDTO } from '../../mocks/serializadores.js';
import SesionProvider from '../../sesion/SesionProvider.jsx';
import { FILTROS_DE_DESTACADOS, LIMITE_DE_DESTACADOS } from './destacados.js';
import Landing from './Landing.jsx';

/*
 * Vista de estados de la portada (D19, N-108, lineamientos sección 4): una variante por estado.
 *
 * CÓMO SE ARMA EL ESTADO: con un QueryClient precargado y sin red, no con worker.use(...) de MSW. /catalogo dibuja
 * TODAS las variantes de una entrada en la misma página y a la vez; los handlers de MSW son globales al worker, así
 * que un escenario («GET /api/proyectos nunca responde») le cambiaría la respuesta a las demás variantes. Con una
 * caché propia por variante cada una es independiente y no depende del orden en que se abran:
 *   · con datos y vacío: la caché ya tiene la respuesta, armada con los fixtures y los mismos serializadores y
 *     filtros que usan los handlers de MSW (contrato final), y con las mismas claves que usan los hooks de src/api;
 *   · cargando: la caché no tiene nada y las consultas no salen (`enabled: false`), así queda cargando;
 *   · error de red, 403 y 404: la consulta queda en estado de error con un ErrorDeApi, como lo deja la API real.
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

const error = (status, codigo) =>
  new ErrorDeApi({
    status,
    codigo,
    frase: fraseDeError({ codigo, status }),
    sinRespuesta: false,
    cuerpo: null,
  });
const errorDeRed = () =>
  new ErrorDeApi({
    status: null,
    codigo: null,
    frase: FRASES.RED,
    sinRespuesta: true,
    cuerpo: null,
  });

/** Deja la consulta en error, como la deja un pedido fallido: sin datos y con el ErrorDeApi. */
function ponerError(client, queryKey, causa) {
  const consulta = client.getQueryCache().build(client, client.defaultQueryOptions({ queryKey }));
  consulta.setState({
    status: 'error',
    fetchStatus: 'idle',
    error: causa,
    errorUpdateCount: 1,
    errorUpdatedAt: Date.now(),
    fetchFailureCount: 1,
    fetchFailureReason: causa,
  });
}

const CLAVES = [claveDeDestacados, claveDelTotalDeProyectos, claveDelTotalDePersonas];

const ESCENARIOS = {
  conDatos(client) {
    client.setQueryData(claveDeDestacados, destacados());
    client.setQueryData(claveDelTotalDeProyectos, sobreDeTotal(db.proyectos.map(proyectoDTO)));
    client.setQueryData(claveDelTotalDePersonas, sobreDeTotal(db.colaboradoras));
  },
  // Sin búsquedas abiertas, pero con la plataforma en marcha: las cifras siguen siendo reales
  sinBusquedasAbiertas(client) {
    client.setQueryData(
      claveDeDestacados,
      paginar([], { pagina: 1, limite: LIMITE_DE_DESTACADOS })
    );
    client.setQueryData(claveDelTotalDeProyectos, sobreDeTotal(db.proyectos.map(proyectoDTO)));
    client.setQueryData(claveDelTotalDePersonas, sobreDeTotal(db.colaboradoras));
  },
  // La plataforma recién estrenada: ni proyectos ni personas, y las cifras dicen cero
  plataformaVacia(client) {
    client.setQueryData(
      claveDeDestacados,
      paginar([], { pagina: 1, limite: LIMITE_DE_DESTACADOS })
    );
    client.setQueryData(claveDelTotalDeProyectos, sobreDeTotal([]));
    client.setQueryData(claveDelTotalDePersonas, sobreDeTotal([]));
  },
  cargando() {},
  errorDeRed(client) {
    for (const clave of CLAVES) ponerError(client, clave, errorDeRed());
  },
  sinPermiso(client) {
    for (const clave of CLAVES) ponerError(client, clave, error(403, CodigoDeError.SIN_PERMISO));
  },
  noExiste(client) {
    for (const clave of CLAVES) ponerError(client, clave, error(404, CodigoDeError.NO_ENCONTRADO));
  },
  // Falla solo la cifra de personas: la de proyectos y los destacados se ven
  falloUnaCifra(client) {
    client.setQueryData(claveDeDestacados, destacados());
    client.setQueryData(claveDelTotalDeProyectos, sobreDeTotal(db.proyectos.map(proyectoDTO)));
    ponerError(client, claveDelTotalDePersonas, errorDeRed());
  },
};

function armarCliente(escenario) {
  // Sin consultas automáticas ni reintentos: la caché es la que armó el escenario. Sin vencimiento ni recolección,
  // para que no cambie sola mientras alguien mira la variante.
  const client = crearQueryClient({
    defaultOptions: {
      queries: { enabled: false, retry: false, staleTime: Infinity, gcTime: Infinity },
    },
  });
  ESCENARIOS[escenario](client);
  return client;
}

const sesionDe = (rol, nombre) => ({ ...usuarios.find((u) => u.rol === rol), nombre });

/**
 * La portada en un escenario. El título baja a <h3>: la vista de /catalogo ya tiene su <h1> y un <h2> por variante.
 * Cada montaje arma su propia caché, así las variantes no se pisan.
 */
function Muestra({ escenario, usuario = null }) {
  const [client] = useState(() => armarCliente(escenario));
  return (
    <ProveedorDeConsultas client={client}>
      <SesionProvider usuario={usuario}>
        <Landing nivelTitulo={3} />
      </SesionProvider>
    </ProveedorDeConsultas>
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
