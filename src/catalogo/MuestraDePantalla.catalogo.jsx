import { sesionColaboradora } from '../layout/muestras.js';
import { enCantidad, escenarios } from '../mocks/escenarios.js';
import { db } from '../mocks/estado.js';
import { proyectoDTO } from '../mocks/serializadores.js';
import { errorDeMuestra, ponerCargando, ponerDatos, ponerError } from './estadosDeConsulta.js';
import MuestraDePantalla from './MuestraDePantalla.jsx';
import { claveDeEjemplo, prepararLista } from './datosDeEjemplo.js';
import PantallaDeEjemplo from './PantallaDeEjemplo.jsx';

/*
 * Cómo se arma la vista de estados de una pantalla con <MuestraDePantalla> (la API está en el encabezado de
 * MuestraDePantalla.jsx). La pantalla es PantallaDeEjemplo, una mínima con un hook de src/api, ?pagina=, la sesión,
 * un enlace a otra pantalla y el paginador. Una vista de estados de verdad cambia PantallaDeEjemplo por la suya.
 *
 * Todas las variantes precargan su caché SIN RED, salvo «Varias páginas, con MSW»: es la única que pide
 * GET /api/proyectos, así su handler (conCantidad) no le cambia nada a las demás.
 */

// Los proyectos de los fixtures con la forma del contrato. Se leen, no se reinician
const proyectos = () => db.proyectos.map(proyectoDTO);

export default {
  titulo: 'Muestra de pantalla',
  grupo: 'Fundamentos',
  descripcion:
    'Marco para dibujar una pantalla real en una variante: su propia URL, su propia caché, su sesión, sus handlers de MSW y los encabezados desde <h3>. Las pantallas lo usan en su vista de estados.',
  variantes: [
    {
      nombre: 'Con datos, sin red',
      descripcion:
        'Las dos páginas de los fixtures precargadas: el paginador cambia la URL de esta muestra, no la del catálogo.',
      render: () => (
        <MuestraDePantalla ruta="/proyectos" preparar={prepararLista(proyectos())}>
          <PantallaDeEjemplo />
        </MuestraDePantalla>
      ),
    },
    {
      nombre: 'Varias páginas, con MSW',
      descripcion:
        'Sin caché precargada: responde escenarios.conCantidad con 30 proyectos, solo mientras esta muestra está abierta. Arranca en la página 3.',
      render: () => (
        <MuestraDePantalla
          ruta="/proyectos?pagina=3"
          handlers={[escenarios.conCantidad('/api/proyectos', 30)]}
        >
          <PantallaDeEjemplo />
        </MuestraDePantalla>
      ),
    },
    {
      nombre: 'Muchos resultados, sin red',
      descripcion: 'enCantidad arma 13 copias de los fixtures para la caché: cuatro páginas.',
      render: () => (
        <MuestraDePantalla
          ruta="/proyectos?pagina=4"
          preparar={prepararLista(enCantidad(proyectos(), 13))}
        >
          <PantallaDeEjemplo />
        </MuestraDePantalla>
      ),
    },
    {
      nombre: 'Con sesión',
      descripcion: 'usuario es la sesión del front: la pantalla la lee con useSesion.',
      render: () => (
        <MuestraDePantalla
          ruta="/proyectos"
          usuario={sesionColaboradora}
          preparar={prepararLista(proyectos())}
        >
          <PantallaDeEjemplo />
        </MuestraDePantalla>
      ),
    },
    {
      nombre: 'Vacío',
      render: () => (
        <MuestraDePantalla ruta="/proyectos" preparar={prepararLista([])}>
          <PantallaDeEjemplo />
        </MuestraDePantalla>
      ),
    },
    {
      nombre: 'Cargando',
      descripcion: 'ponerCargando: la respuesta no llega nunca.',
      render: () => (
        <MuestraDePantalla
          ruta="/proyectos"
          preparar={(client) => ponerCargando(client, claveDeEjemplo(1))}
        >
          <PantallaDeEjemplo />
        </MuestraDePantalla>
      ),
    },
    {
      nombre: 'Error de red',
      descripcion:
        'ponerError con errorDeMuestra.red(): la frase es la que arma src/api/cliente.js.',
      render: () => (
        <MuestraDePantalla
          ruta="/proyectos"
          preparar={(client) => ponerError(client, claveDeEjemplo(1), errorDeMuestra.red())}
        >
          <PantallaDeEjemplo />
        </MuestraDePantalla>
      ),
    },
    {
      nombre: 'Sin permiso (403)',
      descripcion: 'errorDeMuestra.sinPermiso(), o cualquier código con errorDeMuestra.conCodigo.',
      render: () => (
        <MuestraDePantalla
          ruta="/proyectos"
          preparar={(client) => ponerError(client, claveDeEjemplo(1), errorDeMuestra.sinPermiso())}
        >
          <PantallaDeEjemplo />
        </MuestraDePantalla>
      ),
    },
    {
      nombre: 'Un enlace a otra pantalla',
      descripcion:
        'Tocá el título del proyecto: la muestra no sale del catálogo y ofrece volver a la pantalla.',
      render: () => (
        <MuestraDePantalla
          ruta="/proyectos"
          preparar={(client) => ponerDatos(client, claveDeEjemplo(1), unoSolo())}
        >
          <PantallaDeEjemplo />
        </MuestraDePantalla>
      ),
    },
  ],
};

const unoSolo = () => ({
  resultados: proyectos().slice(0, 1),
  pagina: 1,
  limite: 4,
  total: 1,
  totalPaginas: 1,
});
