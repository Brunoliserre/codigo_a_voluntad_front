import VolverArriba from './VolverArriba.jsx';

export default {
  titulo: 'VolverArriba',
  grupo: 'Componentes',
  descripcion:
    'Botón flotante «Volver arriba». En la app lo monta el Layout: aparece abajo a la derecha (arriba de la barra inferior del celular) después de bajar dos altos de pantalla, lleva la vista arriba y el foco al contenido.',
  variantes: [
    {
      nombre: 'A la vista',
      descripcion:
        'Así se ve cuando aparece. En la app lleva el foco al <main id="contenido">; esta muestra lo lleva al título de la variante. No se muestra en las pantallas con una barra de acciones pegada abajo ni, en el celular, mientras hay un aviso.',
      render: () => <VolverArriba muestra destino="volver-arriba--a-la-vista" />,
    },
  ],
};
