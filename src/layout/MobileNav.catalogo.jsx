import SesionProvider from '../sesion/SesionProvider.jsx';
import MobileNav from './MobileNav.jsx';
import { sesionColaboradora, sesionColaboradoraNombreLargo, sesionColectivo } from './muestras.js';

// En la app la barra va fija abajo y solo hasta 48em. Acá va en su lugar (fija={false}) y en cualquier ancho.

export default {
  titulo: 'MobileNav',
  grupo: 'Componentes',
  descripcion:
    'Barra inferior del celular (decisiones 22 y 61): sin sesión, Explorar, Ingresar y Crear cuenta; con ' +
    'sesión, los destinos del rol y «Cuenta». El destino actual lleva aria-current, píldora detrás del ' +
    'ícono y negrita.',
  variantes: [
    {
      nombre: 'Sin sesión',
      descripcion:
        'Explorar, Ingresar y Crear cuenta, sin «Cuenta»: «Ingresar» queda a la vista (decisión 61). Se ' +
        'está en Ingresar.',
      render: () => (
        <SesionProvider usuario={null}>
          <MobileNav fija={false} rutaActual="/ingresar" />
        </SesionProvider>
      ),
    },
    {
      nombre: 'Persona colaboradora',
      descripcion:
        'Mensajes con 3 sin leer. Se está en Mis colaboraciones, dentro de Mi actividad.',
      render: () => (
        <SesionProvider usuario={sesionColaboradora}>
          <MobileNav fija={false} sinLeer={3} rutaActual="/mi-actividad/colaboraciones" />
        </SesionProvider>
      ),
    },
    {
      nombre: 'Sin mensajes sin leer',
      descripcion: 'Sin contador (cero o sin dato): no hay insignia. Se está en Explorar.',
      render: () => (
        <SesionProvider usuario={sesionColaboradora}>
          <MobileNav fija={false} rutaActual="/proyectos" />
        </SesionProvider>
      ),
    },
    {
      nombre: 'Muchos sin leer',
      descripcion: 'Más de 99 se ve «99+»; se lee la cantidad entera.',
      render: () => (
        <SesionProvider usuario={sesionColaboradoraNombreLargo}>
          <MobileNav fija={false} sinLeer={1250} rutaActual="/mensajes" />
        </SesionProvider>
      ),
    },
    {
      nombre: 'Colectivo',
      descripcion: 'Mis proyectos, Personas y Cuenta: sin Mensajes. Se está en Personas.',
      render: () => (
        <SesionProvider usuario={sesionColectivo}>
          <MobileNav fija={false} rutaActual="/colaboradoras" />
        </SesionProvider>
      ),
    },
  ],
};
