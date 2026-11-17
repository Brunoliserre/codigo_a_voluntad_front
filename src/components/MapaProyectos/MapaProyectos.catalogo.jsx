import MuestraDePantalla from '../../catalogo/MuestraDePantalla.jsx';
import { errorDeMuestra } from '../../catalogo/estadosDeConsulta.js';
import { precargarCantidades } from './cantidadesDeMuestra.js';
import MapaProyectos from './MapaProyectos.jsx';

/*
 * Vista de estados del mapa de Explorar (N-403). Cada variante va dentro de <MuestraDePantalla>, con su router y su
 * caché precargada SIN RED: las cantidades por provincia son el `total` que respondería GET /proyectos?provincia=<id>
 * &limite=1 con los fixtures, filtrados como el handler de MSW (incluye los de alcance nacional en cada provincia).
 * Los marcadores y la lista llevan a /proyectos?provincia=<id>&vista=lista (la lista filtrada), dentro de la muestra.
 */

const destinoDe = (id) => `/proyectos?provincia=${id}&vista=lista`;
const sinNada = () => {};

function Estado({ filtros = {}, opciones, ...props }) {
  return (
    <MuestraDePantalla
      ruta="/proyectos?vista=mapa"
      preparar={(client) => precargarCantidades(client, filtros, opciones)}
    >
      <MapaProyectos
        filtros={filtros}
        destinoDe={destinoDe}
        onLimpiarFiltros={sinNada}
        onVerLista={sinNada}
        {...props}
      />
    </MuestraDePantalla>
  );
}

const sinCargarElMapa = () => Promise.reject(new Error('No llegó el código del mapa'));

export default {
  titulo: 'MapaProyectos',
  grupo: 'Componentes',
  descripcion:
    'La vista Mapa de Explorar (N-403, D24): un marcador por provincia con su cantidad y la lista equivalente. Leaflet se carga recién al dibujarse.',
  variantes: [
    {
      nombre: 'Con datos',
      descripcion:
        'Los fixtures sin filtros. La lista se ve como una tabla de dos columnas (provincia subrayada a la izquierda, cantidad en negrita a la derecha) y cada fila entera es un enlace, «Provincia: N proyectos». Cada provincia suma los proyectos de alcance nacional; las que quedan en 0 no tienen marcador ni enlace y van al final, en un desplegable. En el celular la lista va antes que el mapa; en escritorio, al lado, con «Ir a la lista de provincias» al enfocar.',
      render: () => <Estado />,
    },
    {
      nombre: 'Provincia elegida',
      descripcion:
        'Con ?provincia=14 en Explorar: Córdoba se marca en la lista con texto («Provincia del filtro», fuera del nombre del enlace, que lleva aria-current) y en el mapa con otra forma de marcador.',
      render: () => <Estado provinciaElegida="14" />,
    },
    {
      nombre: 'Cargando',
      descripcion: 'Las cantidades no llegan: esqueleto después de 300 ms.',
      render: () => <Estado opciones={{ cargando: true }} />,
    },
    {
      nombre: 'Vacío con búsqueda',
      descripcion:
        'Ninguna provincia tiene proyectos con la búsqueda: sugiere otras palabras y ofrece limpiar búsqueda y filtros.',
      render: () => (
        <Estado
          filtros={{ q: 'planetario' }}
          opciones={{ vacio: true }}
          conFiltros
          textoLimpiar="Limpiar búsqueda y filtros"
        />
      ),
    },
    {
      nombre: 'Vacío solo con filtros',
      descripcion:
        'Sin texto buscado y con un filtro que no deja nada: solo sugiere quitar algún filtro.',
      render: () => (
        <Estado filtros={{ estado: 'PAUSADO' }} opciones={{ vacio: true }} conFiltros />
      ),
    },
    {
      nombre: 'Con provincias en 0',
      descripcion:
        'Con un filtro: primero las provincias con proyectos y, al final, un desplegable cerrado «N provincias sin proyectos con estos filtros» (en singular si es una) con una lista con viñetas adentro.',
      render: () => <Estado filtros={{ estado: 'PAUSADO' }} conFiltros />,
    },
    {
      nombre: 'Sin proyectos publicados',
      descripcion: 'Sin filtros y sin proyectos. Sin sesión invita a sumar un colectivo.',
      render: () => <Estado opciones={{ vacio: true }} />,
    },
    {
      nombre: 'Error de red',
      descripcion:
        'Fallan las cantidades: aviso con «Reintentar» (pide a MSW) y «Ver la lista de proyectos».',
      render: () => <Estado opciones={{ error: errorDeMuestra.red() }} />,
    },
    {
      nombre: 'El mapa no carga',
      descripcion:
        'No llega el código de Leaflet: aviso en el lugar del mapa y la lista equivalente sigue siendo la salida.',
      render: () => <Estado cargarMapa={sinCargarElMapa} />,
    },
  ],
};
