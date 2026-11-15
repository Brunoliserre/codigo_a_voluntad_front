import { useEnMuestra } from '../../catalogo/enMuestra.js';
import useTituloDocumento from '../../layout/useTituloDocumento.js';

function PonerTitulo({ titulo }) {
  useTituloDocumento(titulo);
  return null;
}

/**
 * Pone el título de la pestaña («Explorar proyectos · Código a Voluntad»). Es la única versión: la usan las páginas
 * de error de esta carpeta y cualquier pantalla que ponga su título, en lugar de una copia local con
 * useTituloDocumento.
 *
 * - Sin título (`null`, `undefined` o '') no toca la pestaña: una pantalla que muestra el error en el lugar de su
 *   contenido y quiere conservar su propio título.
 * - Dentro de una muestra de /catalogo no la toca (`useEnMuestra`): la pestaña es la del catálogo. La pantalla no
 *   tiene que preguntarlo antes.
 * - Si hay dos a la vez, gana el último que se montó o cambió: cada uno escribe la pestaña en su efecto, que corre al
 *   montarse y cada vez que cambia su título. Si se montan juntos, el de más arriba corre después y gana; si después
 *   cambia el de más abajo (o se monta uno nuevo, como una página de error que aparece), gana ese. Por eso una
 *   pantalla que dibuja una página de error en lugar de su contenido no pone el suyo en ese caso: deja que lo ponga
 *   la página de error, o le pasa `tituloPestana={null}` a la página de error y pone el suyo.
 *
 * Es un componente y no un hook para poder omitirlo con una condición: un hook no puede llamarse a veces sí y a
 * veces no.
 *
 * @example
 *   import TituloDePestana from '../errores/TituloDePestana.jsx';
 *   <TituloDePestana titulo="Mensajes" />
 */
export default function TituloDePestana({ titulo }) {
  const enMuestra = useEnMuestra();
  return titulo && !enMuestra ? <PonerTitulo titulo={titulo} /> : null;
}
