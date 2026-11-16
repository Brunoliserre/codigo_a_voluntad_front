import SesionProvider from '../sesion/SesionProvider.jsx';
import Header from './Header.jsx';
import { sesionColaboradora, sesionColectivo, sesionSinNombre } from './muestras.js';

export default {
  titulo: 'Header',
  grupo: 'Componentes',
  descripcion:
    'Cabecera del sitio. Sin sesión, la marca y un menú; con sesión, los destinos del rol y la cuenta desde 48em (en el celular, solo la marca: el resto está en la barra inferior).',
  variantes: [
    {
      nombre: 'Sin sesión',
      descripcion:
        'En el celular, «Menú» abre Explorar proyectos, Ingresar y Crear cuenta; Esc lo cierra y el foco vuelve al botón. Desde 48em todo queda a la vista.',
      render: () => (
        <SesionProvider usuario={null}>
          <Header rutaActual="/proyectos" />
        </SesionProvider>
      ),
    },
    {
      nombre: 'Persona colaboradora',
      descripcion: 'Mensajes con 12 sin leer: el número se ve y se lee. Se está en Mensajes.',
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
