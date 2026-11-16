import Footer from './Footer.jsx';

export default {
  titulo: 'Footer',
  grupo: 'Componentes',
  descripcion: 'Pie del sitio: qué es Código a Voluntad y de quién es el trabajo.',
  variantes: [
    {
      nombre: 'Normal',
      render: () => <Footer />,
    },
    {
      nombre: 'Con barra inferior',
      descripcion:
        'Con sesión, en el celular, el pie deja abajo el alto de la barra para que no tape su final.',
      render: () => <Footer conBarraInferior />,
    },
  ],
};
