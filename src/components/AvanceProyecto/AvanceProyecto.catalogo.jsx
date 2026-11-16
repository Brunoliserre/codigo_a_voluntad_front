import AvanceProyecto from './AvanceProyecto.jsx';

const columna = {
  display: 'grid',
  gap: 'var(--esp-4)',
};

export default {
  titulo: 'AvanceProyecto',
  grupo: 'Componentes',
  descripcion:
    'Avance de un proyecto: barra continua con rótulo visible y el valor en texto. Nunca hay barra sin rótulo.',
  variantes: [
    {
      nombre: 'Con logros',
      descripcion: 'Con los logros cumplidos y los totales: «3 de 7 logros cumplidos · 43 %».',
      render: () => <AvanceProyecto cumplidos={3} total={7} />,
    },
    {
      nombre: 'Solo el porcentaje',
      descripcion: 'Cuando solo se conoce el porcentaje: «Avance: 40 %».',
      render: () => <AvanceProyecto porcentaje={40} />,
    },
    {
      nombre: 'Extremos',
      descripcion: 'Sin logros cumplidos, con todos cumplidos y con un solo logro.',
      render: () => (
        <div style={columna}>
          <AvanceProyecto cumplidos={0} total={5} />
          <AvanceProyecto cumplidos={6} total={6} />
          <AvanceProyecto cumplidos={1} total={1} />
        </div>
      ),
    },
    {
      nombre: 'Sin logros cargados',
      descripcion: 'No hay nada que medir: se dice en palabras y no se dibuja la barra.',
      render: () => <AvanceProyecto cumplidos={0} total={0} />,
    },
    {
      nombre: 'Porcentaje con decimales',
      descripcion: 'Formato argentino: coma decimal y espacio antes del símbolo.',
      render: () => <AvanceProyecto porcentaje={42.5} />,
    },
    {
      nombre: 'Grande',
      descripcion: 'La versión de la sección «Avance y logros».',
      render: () => <AvanceProyecto grande cumplidos={3} total={7} />,
    },
    {
      nombre: 'Rótulo propio',
      descripcion: 'El rótulo se puede cambiar; siempre se ve.',
      render: () => (
        <AvanceProyecto
          rotulo="Avance de la etapa de relevamiento con las familias de los tres barrios"
          cumplidos={2}
          total={9}
        />
      ),
    },
  ],
};
