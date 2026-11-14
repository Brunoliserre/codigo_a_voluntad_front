import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { rutas } from './rutas.jsx';

const router = createBrowserRouter(rutas);

export default function App() {
  return <RouterProvider router={router} />;
}
