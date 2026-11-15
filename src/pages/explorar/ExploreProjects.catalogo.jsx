import { Rol } from '../../lib/enums.js';
import { usuarios } from '../../mocks/fixtures/index.js';
import ExploreProjects from './ExploreProjects.jsx';
import { errores, muchosProyectos, precargar } from './estadosDeExplorar.js';
import VistaAislada from './VistaAislada.jsx';

/*
 * Vista de estados de Explorar (N-202, N-108). Cada variante es la pantalla real con su propia URL y su propia caché
 * precargada, sin red (estadosDeExplorar.js explica por qué no se usa worker.use). Los encabezados empiezan en <h3>
 * porque la vista ya tiene su <h1> y un <h2> por variante (`muestra`).
 */

function Estado({ url, usuario, ...opciones }) {
  return (
    <VistaAislada url={url} usuario={usuario} preparar={precargar(url, opciones)}>
      <ExploreProjects muestra />
    </VistaAislada>
  );
}

const TREINTA = muchosProyectos(30);
const colaboradora = usuarios.find((usuario) => usuario.rol === Rol.COLABORADORA);

export default {
  titulo: 'Explorar proyectos',
  grupo: 'Pantallas',
  descripcion:
    'Pantalla de /proyectos (N-202) en cada estado. Filtros, orden y página van en la URL de cada muestra; si cambiás un filtro, la muestra pide los datos a MSW.',
  variantes: [
    {
      nombre: 'Con datos',
      descripcion: 'Los proyectos de los fixtures, sin filtros: «Mostrando 1 a 8 de 8 proyectos».',
      render: () => <Estado url="/proyectos" />,
    },
    {
      nombre: 'Con filtros en la URL',
      descripcion:
        '?provincia=14&aceptaPostulaciones=true: el chip y la casilla leen la URL. Córdoba incluye a los colectivos de alcance nacional.',
      render: () => <Estado url="/proyectos?provincia=14&aceptaPostulaciones=true" />,
    },
    {
      nombre: 'Varias páginas',
      descripcion: '30 proyectos, página 2 de 3: contador de tramo y paginador.',
      render: () => (
        <Estado
          url="/proyectos?pagina=2"
          lista={TREINTA}
          paginas={['/proyectos?pagina=1', '/proyectos?pagina=3']}
        />
      ),
    },
    {
      nombre: 'Más allá de la última página',
      descripcion:
        '?pagina=9 con 3 páginas: se muestra la última y la URL de la muestra pasa a ?pagina=3 (con replace).',
      render: () => (
        <Estado url="/proyectos?pagina=9" lista={TREINTA} paginas={['/proyectos?pagina=3']} />
      ),
    },
    {
      nombre: 'Sin resultados con filtros',
      descripcion: 'Vacío con un camino: quitar la búsqueda y los filtros.',
      render: () => <Estado url="/proyectos?q=planetario&estado=PAUSADO" lista={[]} />,
    },
    {
      nombre: 'Sin proyectos publicados',
      descripcion: 'Vacío sin filtros. Sin sesión invita a sumar un colectivo.',
      render: () => <Estado url="/proyectos" lista={[]} />,
    },
    {
      nombre: 'Sin proyectos publicados, con sesión',
      descripcion: 'Con sesión no se ofrece crear otra cuenta.',
      render: () => <Estado url="/proyectos" lista={[]} usuario={colaboradora} />,
    },
    {
      nombre: 'Cargando',
      descripcion:
        'La respuesta no llega: esqueleto después de 300 ms, con el título y los filtros a la vista.',
      render: () => <Estado url="/proyectos" listaCargando />,
    },
    {
      nombre: 'Error de red',
      descripcion: 'Banner con la frase de la red y «Reintentar» (pide a MSW). Los filtros siguen.',
      render: () => <Estado url="/proyectos?estado=ACTIVO" listaConError={errores.red()} />,
    },
    {
      nombre: 'Sin permiso (403)',
      descripcion: 'ErrorPage de sin permiso en lugar de la pantalla.',
      render: () => <Estado url="/proyectos" listaConError={errores.sinPermiso()} />,
    },
    {
      nombre: 'No existe (404)',
      descripcion: 'ErrorPage de no existe, con Explorar e Inicio.',
      render: () => <Estado url="/proyectos" listaConError={errores.noEncontrado()} />,
    },
    {
      nombre: 'Opciones de filtros sin cargar',
      descripcion:
        'Fallan las habilidades: la lista sigue, el chip de habilidades no se dibuja y un aviso ofrece reintentar.',
      render: () => <Estado url="/proyectos" opcionesConError />,
    },
  ],
};
