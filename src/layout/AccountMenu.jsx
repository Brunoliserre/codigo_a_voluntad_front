import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { useContext, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ContextoToast } from '../components/Toast/contexto.js';
import { FRASES } from '../lib/errores.js';
import useSesion from '../sesion/useSesion.js';
import { enlacesDeCuenta, nombreDe, rotuloDeRol } from './destinos.js';
import { Avatar } from './Piezas.jsx';
import styles from './AccountMenu.module.css';

/**
 * Menú de la cuenta (lineamientos, sección 3; decisión 22). Con sesión se ve siempre: en la cabecera desde 48em y
 * como «Cuenta» en la barra inferior del celular, también en la portada y en las páginas de error.
 *
 * Es un Radix DropdownMenu (D18): el disparador es un <button>; Enter, Espacio o flecha abajo lo abren con el foco en
 * la primera opción; las flechas recorren las opciones; Esc lo cierra y devuelve el foco al disparador. Tab también lo
 * cierra con el foco en el disparador (patrón de menú de WAI-ARIA): Radix, solo, anula Tab con el menú abierto.
 * Opciones: el nombre y el rol de la cuenta (rótulo, no se elige), «Mi perfil» (persona colaboradora) o
 * «Mi organización» (colectivo) y «Salir». «Salir» llama a `salir()` de la sesión y, cuando termina, lleva a la
 * portada. Si `salir()` rechaza (por ejemplo, sin conexión), no navega, avisa con un Toast (FRASES.RED, si hay un
 * ToastProvider arriba) y devuelve el foco al disparador.
 *
 * Foco: al elegir una opción que navega («Mi perfil», «Mi organización» o «Salir»), el menú NO devuelve el foco
 * al disparador al cerrarse: lo deja al Layout, que lo lleva al <h1> de la página nueva. Con Esc o Tab, sí vuelve
 * al disparador.
 *
 * Sin sesión no dibuja nada: «Ingresar» y «Crear cuenta» los pone la cabecera.
 *
 * Props
 * - `variante` 'cabecera' (por defecto: avatar y nombre) | 'barra' (avatar y «Cuenta», para la barra inferior;
 *              el menú abre hacia arriba).
 * - `clases`   `{ disparador, icono }`: clases que suma el botón en la variante 'barra', para que tenga la misma
 *              forma que los otros destinos de la barra (las pasa MobileNav). Sin `clases.disparador` (suelto,
 *              como en /catalogo), el botón toma una forma propia: avatar arriba, «Cuenta» abajo y el alto de la
 *              barra inferior, nunca menos de 44 x 44 px.
 *
 *   <AccountMenu />
 *   <AccountMenu variante="barra" />
 */
export default function AccountMenu({ variante = 'cabecera', clases = {} }) {
  const { usuario, salir } = useSesion();
  const navigate = useNavigate();
  // Opcional: en /catalogo el menú va suelto, sin ToastProvider.
  const avisos = useContext(ContextoToast);
  const [abierto, setAbierto] = useState(false);
  const navegaRef = useRef(false);
  const { pathname } = useLocation();
  const disparadorRef = useRef(null);
  if (!usuario) return null;

  const nombre = nombreDe(usuario);
  const enBarra = variante === 'barra';

  async function alSalir() {
    navegaRef.current = true;
    try {
      await salir();
    } catch {
      navegaRef.current = false;
      avisos?.mostrar(FRASES.RED);
      disparadorRef.current?.focus();
      return;
    }
    navigate('/');
  }

  function alTeclearEnMenu(evento) {
    if (evento.key === 'Tab') setAbierto(false);
  }

  function alCerrarDevolverFoco(evento) {
    if (!navegaRef.current) return;
    evento.preventDefault();
    navegaRef.current = false;
  }

  return (
    <DropdownMenu.Root open={abierto} onOpenChange={setAbierto}>
      <DropdownMenu.Trigger
        ref={disparadorRef}
        className={
          enBarra
            ? [clases.disparador ?? styles.barraSuelta, styles.disparadorBarra].join(' ')
            : styles.disparador
        }
      >
        {enBarra ? (
          <>
            <span className={[clases.icono, styles.iconoBarra].filter(Boolean).join(' ')}>
              <Avatar nombre={nombre} chico />
            </span>
            <span aria-hidden="true">Cuenta</span>
            <span className="visually-hidden">{`Cuenta de ${nombre}`}</span>
          </>
        ) : (
          <>
            <Avatar nombre={nombre} />
            <span className="visually-hidden">{`Cuenta de ${nombre}`}</span>
            <span className={styles.nombre} aria-hidden="true">
              {nombre}
            </span>
          </>
        )}
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          className={styles.menu}
          side={enBarra ? 'top' : 'bottom'}
          align="end"
          onKeyDown={alTeclearEnMenu}
          onCloseAutoFocus={alCerrarDevolverFoco}
        >
          <DropdownMenu.Label className={styles.rotulo}>
            <span className={styles.rotuloNombre}>{nombre}</span>
            <span className={styles.rotuloRol}>{rotuloDeRol(usuario.rol)}</span>
          </DropdownMenu.Label>
          <DropdownMenu.Separator className={styles.separador} />
          {enlacesDeCuenta(usuario.rol).map(({ texto, ruta }) => (
            <DropdownMenu.Item
              key={ruta}
              asChild
              className={styles.opcion}
              onSelect={() => {
                // Si ya está en esa página no hay navegación: que Radix devuelva el foco al disparador.
                navegaRef.current = ruta !== pathname;
              }}
            >
              <Link to={ruta}>{texto}</Link>
            </DropdownMenu.Item>
          ))}
          <DropdownMenu.Item className={styles.opcion} onSelect={alSalir}>
            Salir
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
