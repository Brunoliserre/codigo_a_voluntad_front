import InterruptorDeTema from './InterruptorDeTema.jsx';
import UsarTemaDelSistema from './UsarTemaDelSistema.jsx';

export default {
  titulo: 'InterruptorDeTema',
  grupo: 'Componentes',
  descripcion:
    'Pastilla con sol y luna para el modo oscuro (N-401, D16). Va en la cabecera, con y sin sesión; cambia toda la página y se recuerda en este navegador.',
  variantes: [
    {
      nombre: 'Normal',
      descripcion:
        'Sin elección muestra el tema del sistema y lo sigue. Al tocarla, con Enter o Espacio, o arrastrando la perilla de un lado al otro, queda fijada en claro u oscuro.',
      render: () => <InterruptorDeTema />,
    },
    {
      nombre: 'Compacta hasta 64em',
      descripcion:
        'Con `compactoHasta="tableta"` la pastilla sigue en 52×28 px entre 48em y 64em (en el celular siempre lo es). La usa la cabecera con sesión para que destinos, pastilla y cuenta entren en una fila.',
      render: () => <InterruptorDeTema compactoHasta="tableta" />,
    },
    {
      nombre: 'Con la vuelta al sistema',
      descripcion:
        'Con un tema fijado aparece «Usar el tema del sistema» (en la página va en el pie). Al tocarlo se borra la elección y el foco pasa a la línea que lo confirma.',
      render: () => (
        <>
          <InterruptorDeTema />
          <UsarTemaDelSistema />
        </>
      ),
    },
  ],
};
