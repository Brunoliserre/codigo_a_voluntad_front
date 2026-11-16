import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import ProveedorDeConsultas from './api/ProveedorDeConsultas.jsx';
import { queryClient } from './api/queryClient.js';
import { rutas } from './rutas.jsx';
import SesionProvider from './sesion/SesionProvider.jsx';

const router = createBrowserRouter(rutas);

// La sesión va por fuera del router: la leen el Layout, las rutas privadas y las pantallas (src/sesion/). La caché
// de consultas (src/api/queryClient.js) envuelve todo, también la sesión, para que X-09 pueda pedir /auth/yo y
// vaciar la caché al salir con los mismos hooks.
export default function App() {
  return (
    <ProveedorDeConsultas client={queryClient}>
      <SesionProvider>
        <RouterProvider router={router} />
      </SesionProvider>
    </ProveedorDeConsultas>
  );
}
