import SesionProvider from '../sesion/SesionProvider.jsx';
import Header from './Header.jsx';
import { sesionColaboradora, sesionColectivo, sesionSinNombre } from './muestras.js';

export default {
  titulo: 'Header',
  grupo: 'Componentes',
  descripcion:
    'Cabecera del sitio. En el celular, con y sin sesión, la marca y el interruptor de tema: los destinos ' +
    'están en la barra inferior (decisión 61). Desde 48em, sin sesión, el interruptor, Explorar proyectos, ' +
    'Ingresar y Crear cuenta; con sesión, los destinos del rol, el interruptor y la cuenta.',
  variantes: [
    {
      nombre: 'Sin sesión',
      descripcion:
        'En el celular, la marca y la pastilla de sol y luna en una fila: Explorar, Ingresar y Crear cuenta ' +
        'van en la barra inferior. Desde 48em, Explorar proyectos, Ingresar y el botón «Crear cuenta» ' +
        'después de la pastilla.',
      render: () => (
        <SesionProvider usuario={null}>
          <Header rutaActual="/proyectos" />
        </SesionProvider>
      ),
    },
    {
      nombre: 'Persona colaboradora',
      descripcion:
        'Mensajes con 12 sin leer: el número se ve y se lee. Se está en Mensajes. El interruptor de tema va entre los destinos y la cuenta; en el celular, al lado de la marca.',
      render: () => (
        <SesionProvider usuario={sesionColaboradora}>
          <Header sinLeer={12} rutaActual="/mensajes" />
        </SesionProvider>
      ),
    },
    {
      nombre: 'Colectivo',
      descripcion: 'Mis proyectos y Personas. Dentro de un proyecto, Mis proyectos sigue marcado.',
      render: () => (
        <SesionProvider usuario={sesionColectivo}>
          <Header rutaActual="/mis-proyectos/7/equipo" />
        </SesionProvider>
      ),
    },
    {
      nombre: 'Cuenta sin nombre',
      descripcion: 'Si la sesión no trae nombre se muestra el email.',
      render: () => (
        <SesionProvider usuario={sesionSinNombre}>
          <Header rutaActual="/proyectos" />
        </SesionProvider>
      ),
    },
  ],
};
