import MuestraDePantalla from '../../catalogo/MuestraDePantalla.jsx';
import { errorDeMuestra } from '../../catalogo/estadosDeConsulta.js';
import { precargarCantidades } from './cantidadesDeMuestra.js';
import MapaProyectos from './MapaProyectos.jsx';

/*
 * Vista de estados del mapa de Explorar (N-403). Cada variante va dentro de <MuestraDePantalla>, con su router y su
 * caché precargada SIN RED: las cantidades por provincia son el `total` que respondería GET /proyectos?provincia=<id>
 * &limite=1 con los fixtures, filtrados como el handler de MSW (incluye los de alcance nacional en cada provincia).
 * Los marcadores y la lista llevan a /proyectos?provincia=<id>, dentro de la muestra.
 */

const destinoDe = (id) => `/proyectos?provincia=${id}`;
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
        'Los fixtures sin filtros. Cada provincia suma los proyectos de alcance nacional; las que quedan en 0 no tienen marcador ni enlace.',
      render: () => <Estado />,
    },
    {
      nombre: 'Provincia elegida',
      descripcion:
        'Con ?provincia=14 en Explorar: Córdoba se marca en la lista con texto y en el mapa con otra forma de marcador.',
      render: () => <Estado provinciaElegida="14" />,
    },
    {
      nombre: 'Cargando',
      descripcion: 'Las cantidades no llegan: esqueleto después de 300 ms.',
      render: () => <Estado opciones={{ cargando: true }} />,
    },
    {
      nombre: 'Vacío con filtros',
      descripcion: 'Ninguna provincia tiene proyectos con estos filtros: se ofrece limpiarlos.',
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
