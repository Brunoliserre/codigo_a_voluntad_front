import { QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { crearQueryClientDePrueba } from './queryClient.js';

/**
 * Provee la caché de TanStack Query. En src/App.jsx recibe el `queryClient` de la app. Sin `client`, crea uno
 * propio de prueba al montarse (sin reintentos): es lo que usa cada muestra de /catalogo (src/catalogo/Catalog.jsx
 * envuelve cada variante), así una vista de pantalla con hooks de src/api anda sin preparar nada y no comparte la
 * caché con otra variante.
 *
 *   <ProveedorDeConsultas client={queryClient}>…</ProveedorDeConsultas>   // la app
 *   <ProveedorDeConsultas>…</ProveedorDeConsultas>                        // una muestra aislada
 *
 * @param {object} props
 * @param {import('@tanstack/react-query').QueryClient} [props.client]
 * @param {import('react').ReactNode} props.children
 */
export default function ProveedorDeConsultas({ client, children }) {
  const [propio] = useState(() => client ?? crearQueryClientDePrueba());
  return <QueryClientProvider client={client ?? propio}>{children}</QueryClientProvider>;
}
