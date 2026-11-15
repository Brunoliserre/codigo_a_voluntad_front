import { useEffect, useRef, useState } from 'react';
import { ErrorDeApi } from '../../api/cliente.js';
import ToastProvider from '../../components/Toast/ToastProvider.jsx';
import useToast from '../../components/Toast/useToast.js';
import { EstadoColaboracion, ORDENES } from '../../lib/enums.js';
import { CodigoDeError, FRASES, FRASES_POR_CODIGO } from '../../lib/errores.js';
import ApplicationsView from './ApplicationsView.jsx';
import { postulaciones, sobreDe } from './muestras.js';

/*
 * Vista de estados de Mis postulaciones (N-205, D4 y D19).
 *
 * Cómo se arma cada estado: SIN RED. Cada variante le pasa su dato a ApplicationsView por props (el mismo `sobre` y
 * el mismo ErrorDeApi que la página saca de usePostulacionesPropias). No se usó worker.use(...) de MSW porque todas
 * las variantes de una entrada se montan a la vez en la misma página y los handlers del worker son globales: una
 * variante pisaría a otra y el resultado dependería del orden en que se abren. Tampoco hace falta precargar un
 * QueryClient: la vista no usa hooks. La conexión con los hooks, la URL, MSW y la caché la cubre el test de
 * integración (MyApplicationsPage.test.jsx), con los mismos handlers y escenarios que usa el resto de los tests.
 *
 * El retiro de «Con datos» y de «Retiro con error» es simulado: espera un momento (para ver «Retirando postulación…»)
 * y cambia el estado en la propia muestra. Los datos de muestra están en muestras.js.
 */

const esperar = (ms) => new Promise((resolver) => setTimeout(resolver, ms));

const errorDeApi = ({ status, codigo = null, frase, sinRespuesta = false }) =>
  new ErrorDeApi({ status, codigo, frase, sinRespuesta, cuerpo: null });

const ERRORES = {
  red: errorDeApi({ status: null, frase: FRASES.RED, sinRespuesta: true }),
  sinPermiso: errorDeApi({
    status: 403,
    codigo: CodigoDeError.SIN_PERMISO,
    frase: FRASES.SIN_PERMISO,
  }),
  noExiste: errorDeApi({
    status: 404,
    codigo: CodigoDeError.NO_ENCONTRADO,
    frase: FRASES.NO_ENCONTRADO,
  }),
  sinSesion: errorDeApi({
    status: 401,
    codigo: CodigoDeError.NO_AUTENTICADO,
    frase: FRASES_POR_CODIGO[CodigoDeError.NO_AUTENTICADO],
  }),
  conflicto: errorDeApi({
    status: 409,
    codigo: CodigoDeError.ESTADO_COLABORACION_INVALIDO,
    frase: FRASES_POR_CODIGO[CodigoDeError.ESTADO_COLABORACION_INVALIDO],
  }),
};

// Props que comparten todas las muestras: el <h1> de la pantalla pasa a <h3> (la vista del catálogo ya tiene su <h1> y
// un <h2> por variante) y ErrorPage no mueve el foco al montarse (si no, tres muestras se lo disputarían).
const EN_CATALOGO = { nivel: 3, enfocarError: false, rutaIngreso: '/ingresar' };

/** La lista con el retiro y el orden simulados. `fallaAlRetirar` hace que confirmar termine con un 409. */
function ConRetiroSimulado({ fallaAlRetirar = false }) {
  const { mostrar } = useToast();
  const [lista, setLista] = useState(postulaciones);
  const [orden, setOrden] = useState(ORDENES.RECIENTES);

  async function retirar(postulacion) {
    await esperar(1200);
    if (fallaAlRetirar) throw ERRORES.conflicto;
    setLista((actual) =>
      actual.map((item) =>
        item.id === postulacion.id ? { ...item, estado: EstadoColaboracion.CANCELADA } : item
      )
    );
    mostrar(`Retiraste tu postulación a «${postulacion.proyecto.titulo}»`);
  }

  const resultados = orden === ORDENES.ANTIGUOS ? [...lista].reverse() : lista;
  return (
    <ApplicationsView
      {...EN_CATALOGO}
      sobre={sobreDe(resultados)}
      orden={orden}
      onOrdenChange={setOrden}
      onRetirar={retirar}
    />
  );
}

/** El Banner con «Reintentar»: reintentar tarda un momento y vuelve a fallar, como con la red todavía caída. */
function ConReintento({ conLista = false }) {
  const [reintentando, setReintentando] = useState(false);
  const temporizador = useRef(null);
  useEffect(() => () => clearTimeout(temporizador.current), []);

  function reintentar() {
    setReintentando(true);
    temporizador.current = setTimeout(() => setReintentando(false), 1500);
  }

  return (
    <ApplicationsView
      {...EN_CATALOGO}
      sobre={conLista ? sobreDe(postulaciones.slice(0, 3)) : undefined}
      error={ERRORES.red}
      onReintentar={reintentar}
      reintentando={reintentando}
    />
  );
}

export default {
  titulo: 'Mis postulaciones',
  grupo: 'Pantallas',
  descripcion:
    'Mi actividad / Mis postulaciones (N-205): la lista de la persona con su estado y el retiro de una pendiente con confirmación. Cada variante es un estado de la pantalla, sin red (ver el comentario de este archivo).',
  variantes: [
    {
      nombre: 'Con datos',
      descripcion:
        'Una postulación de cada situación. Retirar una pendiente abre el diálogo; al confirmar, la tarjeta pasa a Cancelada, el contador baja con ella y el foco va a su título. El orden cambia la lista.',
      render: () => (
        <ToastProvider>
          <ConRetiroSimulado />
        </ToastProvider>
      ),
    },
    {
      nombre: 'Retiro con error',
      descripcion:
        'Confirmar el retiro responde un conflicto: el diálogo sigue abierto y dice qué pasó con su frase, sin códigos.',
      render: () => (
        <ToastProvider>
          <ConRetiroSimulado fallaAlRetirar />
        </ToastProvider>
      ),
    },
    {
      nombre: 'Varias páginas',
      descripcion:
        'La página 2 de 3: el tramo («Mostrando 7 a 12 de 14») y el paginador. Los contadores dicen «En esta página» porque cuentan solo lo que se ve.',
      render: () => (
        <ApplicationsView
          {...EN_CATALOGO}
          sobre={sobreDe(postulaciones, { pagina: 2, limite: 6, total: 14 })}
        />
      ),
    },
    {
      nombre: 'Una sola postulación',
      descripcion: 'Con una sola no hay nada que ordenar: el desplegable no aparece.',
      render: () => (
        <ApplicationsView {...EN_CATALOGO} sobre={sobreDe(postulaciones.slice(0, 1))} />
      ),
    },
    {
      nombre: 'Vacío',
      descripcion: 'Dice qué significa y deja un camino a Explorar proyectos.',
      render: () => <ApplicationsView {...EN_CATALOGO} sobre={sobreDe([])} />,
    },
    {
      nombre: 'Cargando',
      descripcion:
        'El título ya está y debajo van los esqueletos, que aparecen si la espera pasa de 300 ms.',
      render: () => <ApplicationsView {...EN_CATALOGO} cargando />,
    },
    {
      nombre: 'Error de red',
      descripcion: 'Banner con lo que pasó, cómo seguir y «Reintentar».',
      render: () => <ConReintento />,
    },
    {
      nombre: 'Error con la lista a la vista',
      descripcion:
        'Si ya había una lista y falla el pedido siguiente, la lista queda y el Banner avisa arriba.',
      render: () => <ConReintento conLista />,
    },
    {
      nombre: 'Sin permiso (403)',
      descripcion: 'Reemplaza a la pantalla: qué pasó y un camino de vuelta.',
      render: () => <ApplicationsView {...EN_CATALOGO} error={ERRORES.sinPermiso} />,
    },
    {
      nombre: 'No existe (404)',
      descripcion: 'Reemplaza a la pantalla: dice qué pasó y ofrece Explorar proyectos.',
      render: () => <ApplicationsView {...EN_CATALOGO} error={ERRORES.noExiste} />,
    },
    {
      nombre: 'Sin sesión (401)',
      descripcion:
        'Tu sesión venció: lleva a ingresar. El enganche con el manejo global del 401 es de X-09; acá solo se ve el estado.',
      render: () => <ApplicationsView {...EN_CATALOGO} error={ERRORES.sinSesion} />,
    },
  ],
};
