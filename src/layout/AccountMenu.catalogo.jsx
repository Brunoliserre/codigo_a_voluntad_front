import SesionProvider from '../sesion/SesionProvider.jsx';
import AccountMenu from './AccountMenu.jsx';
import {
  sesionColaboradora,
  sesionColectivo,
  sesionColectivoNombreLargo,
  sesionSinNombre,
} from './muestras.js';

// «Salir» acá no cierra nada: el SesionProvider de muestra no tiene sesión real. Igual lleva a la portada.

export default {
  titulo: 'AccountMenu',
  grupo: 'Componentes',
  descripcion:
    'Menú de la cuenta con Radix DropdownMenu: Enter o flecha abajo lo abren, las flechas recorren las opciones y Esc lo cierra con el foco de vuelta en el botón.',
  variantes: [
    {
      nombre: 'Persona colaboradora',
      descripcion: 'Su nombre y rol, «Mi perfil» y «Salir».',
      render: () => (
        <SesionProvider usuario={sesionColaboradora}>
          <AccountMenu />
        </SesionProvider>
      ),
    },
    {
      nombre: 'Colectivo',
      descripcion: 'Su nombre y rol, «Mi organización» y «Salir».',
      render: () => (
        <SesionProvider usuario={sesionColectivo}>
          <AccountMenu />
        </SesionProvider>
      ),
    },
    {
      nombre: 'En la barra inferior',
      descripcion: 'Avatar y «Cuenta»; el menú abre hacia arriba.',
      render: () => (
        <SesionProvider usuario={sesionColectivoNombreLargo}>
          <AccountMenu variante="barra" />
        </SesionProvider>
      ),
    },
    {
      nombre: 'Nombre largo y sin nombre',
      descripcion: 'El nombre largo se corta en el botón; sin nombre se muestra el email.',
      render: () => (
        <>
          <SesionProvider usuario={sesionColectivoNombreLargo}>
            <AccountMenu />
          </SesionProvider>
          <SesionProvider usuario={sesionSinNombre}>
            <AccountMenu />
          </SesionProvider>
        </>
      ),
    },
  ],
};
