import SesionProvider from '../sesion/SesionProvider.jsx';
import Layout from './Layout.jsx';
import { sesionColaboradora, sesionColectivo, sesionColectivoNombreLargo } from './muestras.js';

// En /catalogo el Layout va con `muestra`: el contenido en un <div> (la vista ya tiene su <main>) y la barra
// inferior en su lugar. Los enlaces navegan de verdad: para volver, «atrás» del navegador.
const Contenido = () => (
  <p>
    Acá va la página. En el celular, con y sin sesión, la cabecera queda con la marca y el
    interruptor de tema y los destinos bajan a la barra; desde 48em van arriba y la barra no está.
  </p>
);

export default {
  titulo: 'Layout',
  grupo: 'Componentes',
  descripcion:
    'Marco de todas las páginas: enlace de salto, cabecera, contenido, pie y la barra inferior del celular, ' +
    'con y sin sesión. Lee la sesión con useSesion() y monta los avisos (Toast).',
  variantes: [
    {
      nombre: 'Sin sesión',
      descripcion:
        'Explorar, Ingresar y Crear cuenta: en la barra inferior en el celular y en la cabecera desde 48em.',
      render: () => (
        <SesionProvider usuario={null}>
          <Layout muestra rutaActual="/proyectos">
            <Contenido />
          </Layout>
        </SesionProvider>
      ),
    },
    {
      nombre: 'Persona colaboradora',
      descripcion:
        'Explorar, Mi actividad, Mensajes con 3 sin leer y Cuenta. Se está en Mi actividad.',
      render: () => (
        <SesionProvider usuario={sesionColaboradora}>
          <Layout muestra sinLeer={3} rutaActual="/mi-actividad/postulaciones">
            <Contenido />
          </Layout>
        </SesionProvider>
      ),
    },
    {
      nombre: 'Colectivo',
      descripcion:
        'Mis proyectos, Personas y Cuenta. Sin Mensajes hasta que exista el endpoint de enviados.',
      render: () => (
        <SesionProvider usuario={sesionColectivo}>
          <Layout muestra rutaActual="/mis-proyectos">
            <Contenido />
          </Layout>
        </SesionProvider>
      ),
    },
    {
      nombre: 'Nombre de cuenta largo',
      descripcion: 'El nombre se corta con puntos suspensivos en la cabecera y entero en el menú.',
      render: () => (
        <SesionProvider usuario={sesionColectivoNombreLargo}>
          <Layout muestra rutaActual="/colaboradoras">
            <Contenido />
          </Layout>
        </SesionProvider>
      ),
    },
  ],
};
