import { useParams, useSearchParams } from 'react-router-dom';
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

const PASOS_DE_REGISTRO = 3;

/**
 * Paso del registro que dice la URL (?paso=N, decisión de Nico del 14/11/2026). Sin ?paso, o con un valor que no
 * es un entero de 1 a PASOS_DE_REGISTRO, es el paso 1.
 */
function pasoDeRegistro(valor) {
  const paso = Number(valor);
  return Number.isInteger(paso) && paso >= 1 && paso <= PASOS_DE_REGISTRO ? paso : 1;
}

/**
 * Página provisoria del registro de cada rol. El formulario (Stepper) es de Tomás (ficha de N-114): cada paso va
 * en la URL como ?paso=N, así «atrás» del navegador vuelve un paso y recargar no lo pierde (ver src/rutas.jsx).
 * Hoy solo muestra en qué paso está.
 */
export default function RegisterPage() {
  const { rol } = useParams();
  const [parametros] = useSearchParams();
  const pagina = Object.hasOwn(POR_ROL, rol) ? POR_ROL[rol] : null;
  if (!pagina) return <NotFoundPage />;
  const paso = pasoDeRegistro(parametros.get('paso'));
  return (
    <PlaceholderPage {...pagina} responsable="Tomás" item="ficha de N-114">
      <p>{`Paso ${paso} de ${PASOS_DE_REGISTRO}`}</p>
    </PlaceholderPage>
  );
}
