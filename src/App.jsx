import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { rutas } from './rutas.jsx';
import SesionProvider from './sesion/SesionProvider.jsx';

const router = createBrowserRouter(rutas);

// La sesión va por fuera del router: la leen el Layout, las rutas privadas y las pantallas (src/sesion/).
export default function App() {
  return (
    <SesionProvider>
      <RouterProvider router={router} />
    </SesionProvider>
  );
}
