import SelectorDeTema from './SelectorDeTema.jsx';

export default {
  titulo: 'SelectorDeTema',
  grupo: 'Componentes',
  descripcion:
    'Claro, oscuro o sistema (N-401, D16). Va en el pie; elegir un tema cambia toda la página y se recuerda en este navegador.',
  variantes: [
    {
      nombre: 'Normal',
      descripcion:
        '«Sistema» sigue la preferencia del dispositivo y borra lo guardado. Con el teclado, Tab llega al grupo y las flechas cambian la opción.',
      render: () => <SelectorDeTema />,
    },
  ],
};
