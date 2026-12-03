import CupoChip from './CupoChip.jsx';

const fila = {
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: 'var(--esp-2)',
};

export default {
  titulo: 'CupoChip',
  grupo: 'Componentes',
  descripcion:
    'Cupo de un perfil en una línea. El número va siempre en texto; cuando el cupo está completo lo dice en palabras y el chip pasa a contorno.',
  variantes: [
    {
      nombre: 'Con lugares libres',
      descripcion: 'Dos de tres lugares ocupados.',
      render: () => <CupoChip ocupados={2} lugares={3} />,
    },
    {
      nombre: 'Sin ocupar',
      descripcion: '0 de N: todos los lugares libres.',
      render: () => <CupoChip ocupados={0} lugares={3} />,
    },
    {
      nombre: 'Cupo completo',
      descripcion: 'Dice «cupo completo» en palabras y se ve de contorno, no solo con otro color.',
      render: () => <CupoChip ocupados={3} lugares={3} />,
    },
    {
      nombre: 'Sin recibir postulaciones',
      descripcion:
        'recibePostulaciones={false} (proyecto finalizado, pausado o cancelado, o búsqueda cerrada): solo cuántos lugares hay ocupados, sin «cupo completo».',
      render: () => (
        <div style={fila}>
          <CupoChip ocupados={1} lugares={2} recibePostulaciones={false} />
          <CupoChip ocupados={3} lugares={3} recibePostulaciones={false} />
        </div>
      ),
    },
    {
      nombre: 'Un solo lugar',
      descripcion: 'Singular: «lugar ocupado».',
      render: () => (
        <div style={fila}>
          <CupoChip ocupados={0} lugares={1} />
          <CupoChip ocupados={1} lugares={1} />
        </div>
      ),
    },
    {
      nombre: 'Sin límite de lugares',
      descripcion:
        'Perfil sin tope (cupo null en el backend): dice cuántos lugares hay ocupados y que no tiene límite. Nunca se llena.',
      render: () => (
        <div style={fila}>
          <CupoChip ocupados={0} lugares={null} />
          <CupoChip ocupados={1} lugares={null} />
          <CupoChip perfil="Diseño UX/UI" ocupados={3} lugares={null} />
        </div>
      ),
    },
    {
      nombre: 'Con el nombre del perfil',
      descripcion: 'Para listas de perfiles: cada chip dice de cuál habla.',
      render: () => (
        <ul style={{ ...fila, listStyle: 'none', margin: 0, padding: 0 }}>
          <li>
            <CupoChip perfil="Back-end" ocupados={1} lugares={2} />
          </li>
          <li>
            <CupoChip perfil="Front-end" ocupados={1} lugares={1} />
          </li>
          <li>
            <CupoChip perfil="Diseño UX/UI" ocupados={0} lugares={1} />
          </li>
        </ul>
      ),
    },
    {
      nombre: 'Texto largo',
      descripcion: 'En un ancho angosto (320 px) se parte en líneas y no desborda.',
      render: () => (
        <div style={{ maxWidth: 'var(--ancho-tarjeta-min)' }}>
          <CupoChip
            perfil="Desarrollo de aplicaciones móviles multiplataforma"
            ocupados={11}
            lugares={12}
          />
        </div>
      ),
    },
  ],
};
