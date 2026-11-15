import {
  EstadoColaboracion,
  EstadoProyecto,
  rotulo,
  rotuloDeColaboracion,
  tonoDeColaboracion,
} from '../../lib/enums.js';
import StatusPill from './StatusPill.jsx';

const fila = {
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: 'var(--esp-2)',
};

// Tilde de la maqueta (símbolo i-check). Solo para mostrar el prop `icono`: en la app lo da el componente Icon.
const tilde = (
  <svg viewBox="0 0 24 24" focusable="false">
    <path d="M20.7 5.3a1 1 0 0 1 0 1.4l-11 11a1 1 0 0 1-1.4 0l-5-5a1 1 0 1 1 1.4-1.4L9 15.6 19.3 5.3a1 1 0 0 1 1.4 0z" />
  </svg>
);

export default {
  titulo: 'StatusPill',
  grupo: 'Componentes',
  descripcion:
    'Estado en palabras, en una píldora de contorno. El color acompaña al texto y no es un botón: sin sombra, sin hover y sin cursor de mano.',
  variantes: [
    {
      nombre: 'Tonos',
      descripcion:
        'Neutro, positivo, atención, negativo e informativo. En todos el estado se lee en el texto.',
      render: () => (
        <div style={fila}>
          <StatusPill tono="neutro" texto="Búsqueda cerrada" />
          <StatusPill tono="positivo" texto={rotulo(EstadoColaboracion, 'ACEPTADA')} />
          <StatusPill tono="atencion" texto={rotulo(EstadoColaboracion, 'PENDIENTE')} />
          <StatusPill tono="negativo" texto={rotulo(EstadoColaboracion, 'RECHAZADA')} />
          <StatusPill tono="informativo" texto="2 sin leer" />
        </div>
      ),
    },
    {
      nombre: 'Con ícono',
      descripcion: 'La forma refuerza el texto; el ícono es decorativo y los lectores lo saltean.',
      render: () => (
        <div style={fila}>
          <StatusPill tono="positivo" icono={tilde} texto="Cumplido el 12 de septiembre de 2026" />
          <StatusPill
            tono="positivo"
            icono={tilde}
            texto={rotulo(EstadoColaboracion, 'ACEPTADA')}
          />
        </div>
      ),
    },
    {
      nombre: 'Sin tono',
      descripcion: 'Sin tono, o con un tono que no existe, cae en neutro.',
      render: () => (
        <div style={fila}>
          <StatusPill texto={rotuloDeColaboracion('CANCELADA')} />
          <StatusPill tono="inventado" texto={rotulo(EstadoProyecto, 'FINALIZADO')} />
        </div>
      ),
    },
    {
      nombre: 'Colaboraciones vistas por el colectivo',
      descripcion:
        'Rótulos y tonos de rotuloDeColaboracion y tonoDeColaboracion (lib/enums.js, decisión 38). Ninguna pantalla los escribe a mano.',
      render: () => (
        <div style={fila}>
          {[
            ['PENDIENTE'],
            ['ACEPTADA'],
            ['RECHAZADA'],
            ['CANCELADA', 'COLABORADORA'],
            ['FINALIZADA', 'COLECTIVO'],
            ['CANCELADA', 'CIERRE_DEL_PROYECTO'],
            ['FINALIZADA', 'CIERRE_DEL_PROYECTO'],
          ].map(([estado, bajaPor]) => (
            <StatusPill
              key={`${estado}-${bajaPor}`}
              tono={tonoDeColaboracion(estado, bajaPor)}
              texto={rotuloDeColaboracion(estado, bajaPor)}
            />
          ))}
        </div>
      ),
    },
    {
      nombre: 'Texto largo',
      descripcion:
        'En un ancho angosto (como un celular de 320 px) el texto se parte en líneas y no desborda.',
      render: () => (
        <div style={{ maxWidth: 'var(--ancho-tarjeta-min)' }}>
          <StatusPill
            tono="atencion"
            texto="Pendiente de respuesta de la organización desde hace varios días"
          />
        </div>
      ),
    },
  ],
};
