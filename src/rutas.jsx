import HomePage from './pages/HomePage.jsx';

// Mapa de rutas. Por ahora solo la portada provisoria; el mapa real (N-107) reemplaza esta lista.
// /catalogo existe solo en desarrollo (D19): en el build de producción import.meta.env.DEV es false, la rama
// se elimina y el import dinámico no genera ningún archivo en dist.
export const rutas = [
  { path: '/', element: <HomePage /> },
  ...(import.meta.env.DEV
    ? [
        {
          path: '/catalogo/*',
          lazy: () => import('./catalogo/cargar.js').then((m) => m.cargarCatalogo()),
        },
      ]
    : []),
];
