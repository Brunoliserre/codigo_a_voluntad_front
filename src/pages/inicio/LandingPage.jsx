import useTituloDocumento from '../../layout/useTituloDocumento.js';
import Landing from './Landing.jsx';

/**
 * Ruta `/` (N-201): la portada. Pone el título de la pestaña (solo el nombre del sitio, como en la portada de
 * cualquier tienda) y dibuja Landing. El único <h1> de la pantalla es el de Landing, y se dibuja desde el primer
 * dibujo, también mientras cargan los datos: el Layout lleva el foco ahí al volver a la portada.
 */
export default function LandingPage() {
  useTituloDocumento('');
  return <Landing />;
}
