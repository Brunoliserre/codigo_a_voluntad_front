import { useCallback } from 'react';
import { Navigate, useParams, useSearchParams } from 'react-router-dom';
import Skeleton from '../components/Skeleton/Skeleton.jsx';
import useToast from '../components/Toast/useToast.js';
import { inicioDe } from '../layout/destinos.js';
import useTituloDocumento from '../layout/useTituloDocumento.js';
import { Rol } from '../lib/enums.js';
import useSesion from '../sesion/useSesion.js';
import NotFoundPage from './NotFoundPage.jsx';
import FormularioRegistro from './registro/FormularioRegistro.jsx';
import { PASOS } from './registro/reglas.js';
import { PASO_DE_PERFIL } from './registro/textos.js';

// `:rol` de /registro/:rol (mapa del sitio): una página por rol. Otro valor es una ruta que no existe.
const ROL_DE_RUTA = { colaboradora: Rol.COLABORADORA, colectivo: Rol.COLECTIVO };

/**
 * Paso del registro que dice la URL (?paso=N, decisión 28). Sin ?paso, o con un valor que no es un entero de 1 a
 * PASOS, es el paso 1.
 */
function pasoDeRegistro(valor) {
  const paso = Number(valor);
  return Number.isInteger(paso) && paso >= 1 && paso <= PASOS ? paso : 1;
}

const nombreDePaso = (rol, paso) =>
  paso === 1 ? 'Tu cuenta' : paso === 2 ? PASO_DE_PERFIL[rol].titulo : 'Revisá y creá';

function Registro({ rol }) {
  const { usuario, cargando, registrar } = useSesion();
  const { mostrar } = useToast();
  const [parametros, setParametros] = useSearchParams();
  const paso = pasoDeRegistro(parametros.get('paso'));
  // Propuesta de la ficha: la pestaña dice el paso
  useTituloDocumento(`Paso ${paso} de ${PASOS}: ${nombreDePaso(rol, paso)} · Crear cuenta`);

  // «Siguiente» suma una entrada al historial: el «atrás» del navegador vuelve un paso (decisión 28)
  const cambiarPaso = useCallback(
    (nuevo, { replace = false } = {}) =>
      setParametros({ paso: String(nuevo) }, { replace, preventScrollReset: false }),
    [setParametros]
  );

  if (cargando) return <Skeleton cargando etiqueta="Cargando tu sesión…" forma="lineas" />;
  // Con sesión no hay cuenta que crear; también es adonde se llega al crearla (con el toast)
  if (usuario) return <Navigate to={inicioDe(usuario.rol)} replace />;

  return (
    <FormularioRegistro
      key={rol}
      rol={rol}
      paso={paso}
      onPasoChange={cambiarPaso}
      registrar={registrar}
      onCreada={() => mostrar('Creaste tu cuenta.')}
    />
  );
}

/**
 * Crear cuenta de un rol: /registro/colaboradora o /registro/colectivo, con el paso en ?paso=N (ficha
 * docs/ux/flujos/tomas-login-registro.md, N-114). El formulario está en registro/FormularioRegistro.jsx.
 */
export default function RegisterPage() {
  const { rol } = useParams();
  const rolDelRegistro = Object.hasOwn(ROL_DE_RUTA, rol) ? ROL_DE_RUTA[rol] : null;
  if (!rolDelRegistro) return <NotFoundPage />;
  return <Registro rol={rolDelRegistro} />;
}
