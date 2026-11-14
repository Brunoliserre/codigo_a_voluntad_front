import { useParams } from 'react-router-dom';
import NotFoundPage from './NotFoundPage.jsx';
import PlaceholderPage from './PlaceholderPage.jsx';

// `:rol` de /registro/:rol (mapa del sitio): una página por rol. Otro valor es una ruta que no existe.
const POR_ROL = {
  colaboradora: {
    titulo: 'Crear mi cuenta para colaborar',
    descripcion:
      'Registro de una persona que quiere colaborar, en hasta 3 pasos con un resumen al final.',
  },
  colectivo: {
    titulo: 'Sumar mi colectivo',
    descripcion: 'Registro de un colectivo, en hasta 3 pasos con un resumen al final.',
  },
};

export default function RegisterPage() {
  const { rol } = useParams();
  const pagina = Object.hasOwn(POR_ROL, rol) ? POR_ROL[rol] : null;
  if (!pagina) return <NotFoundPage />;
  return <PlaceholderPage {...pagina} responsable="Tomás" item="ficha de N-114" />;
}
