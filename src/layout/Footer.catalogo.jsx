import Footer from './Footer.jsx';

export default {
  titulo: 'Footer',
  grupo: 'Componentes',
  descripcion:
    'Pie del sitio: qué es Código a Voluntad, de quién es el trabajo y, con un tema fijado desde la cabecera, «Usar el tema del sistema».',
  variantes: [
    {
      nombre: 'Normal',
      descripcion:
        'Sin sesión y con sesión es el mismo pie. Si se eligió claro u oscuro con el interruptor de la cabecera, aparece «Usar el tema del sistema», que borra la elección.',
      render: () => <Footer />,
    },
    {
      nombre: 'Con barra inferior',
      descripcion:
        'En el celular, con y sin sesión, el pie deja abajo el alto de la barra para que no tape su final.',
      render: () => <Footer conBarraInferior />,
    },
  ],
};
