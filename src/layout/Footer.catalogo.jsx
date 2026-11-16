import Footer from './Footer.jsx';

export default {
  titulo: 'Footer',
  grupo: 'Componentes',
  descripcion:
    'Pie del sitio: qué es Código a Voluntad, de quién es el trabajo y el selector de tema (claro, oscuro o sistema).',
  variantes: [
    {
      nombre: 'Normal',
      descripcion:
        'Sin sesión y con sesión es el mismo pie, con el selector de tema. Elegir un tema cambia toda la página y se recuerda al recargar.',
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
