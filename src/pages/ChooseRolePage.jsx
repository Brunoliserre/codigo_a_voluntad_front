import { Link, Navigate } from 'react-router-dom';
import Button from '../components/Button/Button.jsx';
import Icon from '../components/Icon/Icon.jsx';
import { inicioDe } from '../layout/destinos.js';
import useTituloDocumento from '../layout/useTituloDocumento.js';
import useSesion from '../sesion/useSesion.js';
import styles from './ChooseRolePage.module.css';

// Los mismos textos de la portada (decisión 15). La bajada va dentro del enlace: es parte de su nombre accesible.
// El ícono es del sprite propio (no un emoji, lineamientos 6.4) y decorativo: no cambia el nombre del enlace
const ROLES = [
  {
    ruta: '/registro/colaboradora',
    titulo: 'Sumarme para colaborar',
    bajada: 'Si programás y querés poner tus horas al servicio de una causa.',
    icono: 'persona',
    variante: 'principal',
  },
  {
    ruta: '/registro/colectivo',
    titulo: 'Sumar mi colectivo',
    bajada: 'Si tu organización necesita software y busca quién lo haga.',
    icono: 'personas',
    variante: 'apoyo',
  },
];

/**
 * Crear cuenta: elegir el rol (ficha docs/ux/flujos/tomas-login-registro.md, N-114). Patrón de cuenta de tienda:
 * primero el lado y después el formulario. Son dos enlaces reales a /registro/:rol, con los botones de rol de la
 * portada (principal y apoyo). Con sesión no hay nada que
 * crear: va al inicio del rol.
 */
export default function ChooseRolePage() {
  const { usuario } = useSesion();
  useTituloDocumento('Crear cuenta');

  if (usuario) return <Navigate to={inicioDe(usuario.rol)} replace />;

  return (
    <div className={styles.pagina}>
      <h1 className={styles.titulo}>Crear tu cuenta</h1>
      <p>Primero, elegí desde qué lado te sumás. Después son tres pasos cortos.</p>
      <ul className={styles.roles}>
        {ROLES.map((rol) => (
          <li key={rol.ruta}>
            <Button
              as={Link}
              to={rol.ruta}
              variante={rol.variante}
              anchoCompleto
              icono={<Icon nombre={rol.icono} className={styles.rolIcono} />}
            >
              <span className={styles.rol}>
                <span className={styles.rolTitulo}>{rol.titulo}</span>
                <span className={styles.rolBajada}>{rol.bajada}</span>
              </span>
            </Button>
          </li>
        ))}
      </ul>
      <p>
        ¿Ya tenés cuenta? <Link to="/ingresar">Ingresar</Link>
      </p>
    </div>
  );
}
