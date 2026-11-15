import SkipLink from './SkipLink.jsx';

export default {
  titulo: 'SkipLink',
  grupo: 'Componentes',
  descripcion:
    '«Saltar al contenido»: el primer foco de cada página. En la app queda fuera de la vista hasta que recibe el foco con Tab; lleva el foco al <main>.',
  variantes: [
    {
      nombre: 'Con foco',
      descripcion:
        'Así se ve cuando se llega con Tab. En la app lleva al <main id="contenido"> del Layout; esta muestra lleva al título de la variante.',
      render: () => <SkipLink muestra destino="skip-link--con-foco" />,
    },
  ],
};
