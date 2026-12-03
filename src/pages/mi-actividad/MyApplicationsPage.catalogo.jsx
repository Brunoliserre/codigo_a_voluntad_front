import { useState } from 'react';
import { HttpResponse, delay, http } from 'msw';
import { claves } from '../../api/claves.js';
import { PAGINACION_Y_ORDEN, armarConsulta } from '../../api/consulta.js';
import {
  errorDeMuestra,
  ponerCargando,
  ponerDatos,
  ponerError,
} from '../../catalogo/estadosDeConsulta.js';
import MuestraDePantalla from '../../catalogo/MuestraDePantalla.jsx';
import { sesionColaboradora } from '../../layout/muestras.js';
import { EstadoColaboracion, ORDENES } from '../../lib/enums.js';
import { enCantidad, escenarios } from '../../mocks/escenarios.js';
import { crearId } from '../../mocks/fixtures/ids.js';
import { paginar, respuestaDeError } from '../../mocks/respuestas.js';
import MyApplicationsPage from './MyApplicationsPage.jsx';
import { postulaciones, sobreDe } from './muestras.js';

/*
 * Vista de estados de Mis postulaciones (N-205, D4 y D19), con <MuestraDePantalla>: cada variante dibuja la página
 * real (MyApplicationsPage) con su propia URL, su caché y su sesión, sin props de muestra.
 *
 * Cómo se arma cada estado
 * - Los estados fijos (vacío, una sola, cargando, errores) precargan la caché SIN RED con ponerDatos, ponerError y
 *   ponerCargando, con la clave que arma usePostulacionesPropias.
 * - Los que se mueven (retirar, ordenar, pasar de página) agregan handlers de MSW solo de esa variante
 *   (`postulacionesSimuladas`): responden la lista y el retiro con los datos de muestras.js, guardan el cambio mientras
 *   la muestra está abierta y esperan un momento para que se vea «Retirando postulación…».
 * - «Reintentar» de los errores de red pide de verdad y la red sigue caída (escenarios.errorDeRed).
 *
 * Cada variante tiene su propia colaboradora (un id propio en `usuario.colaboradoraId`): así sus rutas de MSW no se
 * pisan con las de otra variante abierta en la misma página (ver src/catalogo/mocksDeMuestra.js).
 */

const RUTA = '/mi-actividad/postulaciones';

// Un id por variante. Son UUID válidos que no existen en los fixtures: lo que responden es solo de la muestra
const ID = {
  conDatos: crearId('colaboradora', 901),
  conError: crearId('colaboradora', 902),
  variasPaginas: crearId('colaboradora', 903),
  unaSola: crearId('colaboradora', 904),
  vacio: crearId('colaboradora', 905),
  cargando: crearId('colaboradora', 906),
  errorDeRed: crearId('colaboradora', 907),
  errorConLista: crearId('colaboradora', 908),
  sinPermiso: crearId('colaboradora', 909),
  noExiste: crearId('colaboradora', 910),
  sinSesion: crearId('colaboradora', 911),
};

const usuarioDe = (id) => ({ ...sesionColaboradora, colaboradoraId: id });
const rutaDeLaLista = (id) => `/api/colaboradoras/${id}/postulaciones`;

/** La clave que pide la página (la misma que arma usePostulacionesPropias). */
const claveDe = (id, { pagina = 1, orden = ORDENES.RECIENTES } = {}) =>
  claves.postulaciones.listado(id, armarConsulta({ pagina, orden }, PAGINACION_Y_ORDEN));

/**
 * La lista de la persona y el retiro de una pendiente, para una colaboradora de muestra. `fallaAlRetirar` hace que
 * confirmar termine con un conflicto (409): la postulación no cambia.
 */
function postulacionesSimuladas(id, lista, { fallaAlRetirar = false } = {}) {
  let actuales = lista;
  return [
    http.get(rutaDeLaLista(id), ({ request }) => {
      const { searchParams } = new URL(request.url);
      const pagina = Number(searchParams.get('pagina')) || 1;
      const limite = Number(searchParams.get('limite')) || 10;
      const enOrden =
        searchParams.get('orden') === ORDENES.ANTIGUOS ? [...actuales].reverse() : actuales;
      return HttpResponse.json(paginar(enOrden, { pagina, limite }));
    }),
    http.patch(`${rutaDeLaLista(id)}/:postulacionId`, async ({ params }) => {
      await delay(1200);
      if (fallaAlRetirar) return respuestaDeError('ESTADO_COLABORACION_INVALIDO');
      const cambiada = {
        ...actuales.find((item) => item.id === params.postulacionId),
        estado: EstadoColaboracion.CANCELADA,
        fechaFin: new Date().toISOString(),
      };
      actuales = actuales.map((item) => (item.id === cambiada.id ? cambiada : item));
      return HttpResponse.json(cambiada);
    }),
  ];
}

/** La página en su ruta, con la sesión de esa colaboradora y la caché que arma `preparar`. */
function Muestra({ id, ruta = RUTA, preparar, handlers }) {
  return (
    <MuestraDePantalla ruta={ruta} usuario={usuarioDe(id)} preparar={preparar} handlers={handlers}>
      <MyApplicationsPage />
    </MuestraDePantalla>
  );
}

/** La lista con sus handlers (el retiro y el orden), que guardan su estado mientras la muestra está montada. */
function ConPostulaciones({ id, lista = postulaciones, ruta, pagina = 1, fallaAlRetirar }) {
  const [handlers] = useState(() => postulacionesSimuladas(id, lista, { fallaAlRetirar }));
  const dePagina = lista.slice((pagina - 1) * 10, pagina * 10);
  return (
    <Muestra
      id={id}
      ruta={ruta}
      handlers={handlers}
      preparar={(client) =>
        ponerDatos(
          client,
          claveDe(id, { pagina }),
          sobreDe(dePagina, { pagina, limite: 10, total: lista.length })
        )
      }
    />
  );
}

// Un proyecto distinto en cada copia, para que se lea cada tarjeta
const muchas = enCantidad(postulaciones, 24).map((postulacion, i) => ({
  ...postulacion,
  proyecto: { ...postulacion.proyecto, titulo: `${postulacion.proyecto.titulo} (${i + 1})` },
}));

const conLaRedCaida = (id) => [escenarios.errorDeRed(rutaDeLaLista(id))];

export default {
  titulo: 'Mis postulaciones',
  grupo: 'Pantallas',
  descripcion:
    'Mi actividad / Mis postulaciones (N-205): la lista de la persona con su estado y el retiro de una pendiente con confirmación. Cada variante dibuja la pantalla real en su propia muestra (ver el comentario de este archivo).',
  variantes: [
    {
      nombre: 'Con datos',
      descripcion:
        'Una postulación de cada situación. Retirar una pendiente abre el diálogo; al confirmar, la tarjeta pasa a Cancelada, el contador baja con ella y el foco va a su título. El orden cambia la lista.',
      render: () => <ConPostulaciones id={ID.conDatos} />,
    },
    {
      nombre: 'Retiro con error',
      descripcion:
        'Confirmar el retiro responde un conflicto: el diálogo sigue abierto y dice qué pasó con su frase, sin códigos.',
      render: () => <ConPostulaciones id={ID.conError} fallaAlRetirar />,
    },
    {
      nombre: 'Varias páginas',
      descripcion:
        'La página 2 de 3: el tramo («Mostrando 11 a 20 de 24») y el paginador. Los contadores dicen «En esta página» porque cuentan solo lo que se ve.',
      render: () => (
        <ConPostulaciones
          id={ID.variasPaginas}
          lista={muchas}
          ruta={`${RUTA}?pagina=2`}
          pagina={2}
        />
      ),
    },
    {
      nombre: 'Una sola postulación',
      descripcion: 'Con una sola no hay nada que ordenar: el desplegable no aparece.',
      render: () => (
        <Muestra
          id={ID.unaSola}
          preparar={(client) =>
            ponerDatos(client, claveDe(ID.unaSola), sobreDe(postulaciones.slice(0, 1)))
          }
        />
      ),
    },
    {
      nombre: 'Vacío',
      descripcion: 'Dice qué significa y deja un camino a Explorar proyectos.',
      render: () => (
        <Muestra
          id={ID.vacio}
          preparar={(client) => ponerDatos(client, claveDe(ID.vacio), sobreDe([]))}
        />
      ),
    },
    {
      nombre: 'Cargando',
      descripcion:
        'El título ya está y debajo van los esqueletos, que aparecen si la espera pasa de 300 ms.',
      render: () => (
        <Muestra
          id={ID.cargando}
          preparar={(client) => ponerCargando(client, claveDe(ID.cargando))}
        />
      ),
    },
    {
      nombre: 'Error de red',
      descripcion:
        'Banner con lo que pasó, cómo seguir y «Reintentar»: reintentar pide de verdad y la red sigue caída.',
      render: () => (
        <Muestra
          id={ID.errorDeRed}
          handlers={conLaRedCaida(ID.errorDeRed)}
          preparar={(client) => ponerError(client, claveDe(ID.errorDeRed), errorDeMuestra.red())}
        />
      ),
    },
    {
      nombre: 'Error con la lista a la vista',
      descripcion:
        'Si ya había una lista y falla el pedido siguiente, la lista queda y el Banner avisa arriba.',
      render: () => (
        <Muestra
          id={ID.errorConLista}
          handlers={conLaRedCaida(ID.errorConLista)}
          preparar={(client) => {
            ponerDatos(client, claveDe(ID.errorConLista), sobreDe(postulaciones.slice(0, 3)));
            ponerError(client, claveDe(ID.errorConLista), errorDeMuestra.red());
          }}
        />
      ),
    },
    {
      nombre: 'Sin permiso (403)',
      descripcion: 'Reemplaza a la pantalla: qué pasó y un camino de vuelta.',
      render: () => (
        <Muestra
          id={ID.sinPermiso}
          preparar={(client) =>
            ponerError(client, claveDe(ID.sinPermiso), errorDeMuestra.sinPermiso())
          }
        />
      ),
    },
    {
      nombre: 'No existe (404)',
      descripcion: 'Reemplaza a la pantalla: dice qué pasó y ofrece Explorar proyectos.',
      render: () => (
        <Muestra
          id={ID.noExiste}
          preparar={(client) =>
            ponerError(client, claveDe(ID.noExiste), errorDeMuestra.noEncontrado())
          }
        />
      ),
    },
    {
      nombre: 'Sin sesión (401)',
      descripcion:
        'Tu sesión venció: lleva a ingresar. El enganche con el manejo global del 401 es de X-09; acá solo se ve el estado.',
      render: () => (
        <Muestra
          id={ID.sinSesion}
          preparar={(client) =>
            ponerError(client, claveDe(ID.sinSesion), errorDeMuestra.sinSesion())
          }
        />
      ),
    },
  ],
};
