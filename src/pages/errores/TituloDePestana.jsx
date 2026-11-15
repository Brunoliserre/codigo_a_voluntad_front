import useTituloDocumento from '../../layout/useTituloDocumento.js';

function PonerTitulo({ titulo }) {
  useTituloDocumento(titulo);
  return null;
}

/**
 * Pone el título de la pestaña de una página de error («Sin permiso · Código a Voluntad»). Sin título (`null`), no
 * toca la pestaña: lo usan las muestras de /catalogo, que ya tienen la suya, y una pantalla que muestra el error
 * en el lugar de su contenido y quiere conservar su propio título.
 *
 * Es un componente y no un hook para poder omitirlo con una condición: un hook no puede llamarse a veces sí y a
 * veces no.
 */
export default function TituloDePestana({ titulo }) {
  return titulo ? <PonerTitulo titulo={titulo} /> : null;
}
