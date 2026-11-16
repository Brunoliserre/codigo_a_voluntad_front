import CupoPerfil from './CupoPerfil.jsx';

const columna = {
  display: 'grid',
  gap: 'var(--esp-4)',
};

export default {
  titulo: 'CupoPerfil',
  grupo: 'Componentes',
  descripcion:
    'Cupo de un perfil como barra de segmentos, uno por lugar, con el valor en texto. Ocupado = segmento relleno; libre = segmento de contorno.',
  variantes: [
    {
      nombre: 'Con lugares libres',
      descripcion: 'Uno de dos lugares ocupados.',
      render: () => <CupoPerfil ocupados={1} lugares={2} />,
    },
    {
      nombre: 'Sin ocupar',
      descripcion: '0 de N: todos los segmentos de contorno.',
      render: () => <CupoPerfil ocupados={0} lugares={3} />,
    },
    {
      nombre: 'Cupo completo',
      descripcion: 'Todos los segmentos rellenos y el texto dice «cupo completo».',
      render: () => <CupoPerfil ocupados={3} lugares={3} />,
    },
    {
      nombre: 'Sin recibir postulaciones',
      descripcion:
        'recibePostulaciones={false} (proyecto finalizado, pausado o cancelado, búsqueda cerrada o cupo completo): el texto queda en cuántos lugares hay ocupados, sin «libres» ni «cupo completo». Los segmentos no cambian.',
      render: () => (
        <div style={columna}>
          <CupoPerfil ocupados={1} lugares={2} recibePostulaciones={false} />
          <CupoPerfil ocupados={1} lugares={1} recibePostulaciones={false} />
        </div>
      ),
    },
    {
      nombre: 'Un solo lugar',
      descripcion: 'Singular: «lugar ocupado».',
      render: () => (
        <div style={columna}>
          <CupoPerfil ocupados={0} lugares={1} />
          <CupoPerfil ocupados={1} lugares={1} />
        </div>
      ),
    },
    {
      nombre: 'Cupo grande',
      descripcion: 'Con 12 lugares los segmentos se achican y la barra no desborda a 320 px.',
      render: () => (
        <div style={{ maxWidth: 'var(--ancho-tarjeta-min)' }}>
          <CupoPerfil ocupados={7} lugares={12} />
        </div>
      ),
    },
    {
      nombre: 'Sin lugares definidos',
      descripcion: 'Un perfil sin lugares: solo el texto, sin barra.',
      render: () => <CupoPerfil ocupados={0} lugares={0} />,
    },
  ],
};
