import Toast from './Toast.jsx';
import ToastProvider from './ToastProvider.jsx';
import useToast from './useToast.js';
import styles from './Toast.catalogo.module.css';

// Las muestras con proveedor montan su propia región viva al pie de la ventana: el aviso aparece abajo, centrado.

function Disparar({ texto, children }) {
  const { mostrar } = useToast();
  return (
    <button type="button" className={styles.boton} onClick={() => mostrar(texto)}>
      {children}
    </button>
  );
}

export default {
  titulo: 'Toast',
  grupo: 'Componentes',
  descripcion:
    'Aviso breve que confirma algo que ya pasó. No toma el foco, dura 6 s, se pausa con el puntero o el foco encima y se cierra con el botón o con Esc. Sin «Deshacer».',
  variantes: [
    {
      nombre: 'Con useToast',
      descripcion:
        'El foco queda en el botón que se tocó. Se usa así en las pantallas: <ToastProvider> arriba y useToast().mostrar(texto).',
      render: () => (
        <ToastProvider>
          <Disparar texto="Retiraste tu postulación a «Registro de raciones y donaciones»">
            Mostrar el aviso de retiro
          </Disparar>
        </ToastProvider>
      ),
    },
    {
      nombre: 'Sobre la barra inferior',
      descripcion:
        'Con sobreBarraInferior, en el celular el aviso queda arriba de la barra fija (decisión 22). Desde 48em vuelve al pie.',
      render: () => (
        <ToastProvider sobreBarraInferior>
          <Disparar texto="Aceptaste a Juan Pérez en Back-end">
            Mostrar el aviso sobre la barra
          </Disparar>
        </ToastProvider>
      ),
    },
    {
      nombre: 'Quieto, para revisar el estilo',
      descripcion: 'Fuera de la región viva y sin cierre automático: solo para el catálogo.',
      render: () => <Toast texto="Postulación enviada" duracion={null} />,
    },
    {
      nombre: 'Texto largo',
      descripcion: 'Para revisar el desborde a 320 px y con el texto al 200 %.',
      render: () => (
        <Toast
          texto="Rechazaste la postulación de Florencia Rodríguez Etcheverry al perfil Desarrollo front-end con accesibilidad"
          duracion={null}
        />
      ),
    },
  ],
};
