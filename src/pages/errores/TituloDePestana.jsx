import { useEnMuestra } from '../../catalogo/enMuestra.js';
import useTituloDocumento from '../../layout/useTituloDocumento.js';

function PonerTitulo({ titulo }) {
  useTituloDocumento(titulo);
  return null;
}

/**
 * Pone el título de la pestaña de una página de error («Sin permiso · Código a Voluntad»). Sin título (`null`), no
 * toca la pestaña: una pantalla que muestra el error en el lugar de su contenido y quiere conservar su propio
 * título. Dentro de una muestra de /catalogo tampoco la toca (`useEnMuestra`): la pestaña es la del catálogo.
 *
 * Es un componente y no un hook para poder omitirlo con una condición: un hook no puede llamarse a veces sí y a
 * veces no.
 */
export default function TituloDePestana({ titulo }) {
  const enMuestra = useEnMuestra();
  return titulo && !enMuestra ? <PonerTitulo titulo={titulo} /> : null;
}
