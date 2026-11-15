import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import Button from '../Button/Button.jsx';
import styles from './ErrorPage.module.css';

// Textos de cada tipo. Dicen qué pasó y cómo seguir, sin códigos ni jerga (lineamientos 5.2).
const TIPOS = {
  'no-existe': {
    titulo: 'No encontramos esta página',
    descripcion: 'Puede que el enlace esté incompleto o que la página ya no exista.',
  },
  'sin-permiso': {
    titulo: 'No tenés permiso para ver esta página',
    descripcion:
      'Tu cuenta no tiene acceso a esta página. Si creés que es un error, ingresá con otra cuenta o volvé al inicio.',
  },
  'sesion-vencida': {
    titulo: 'Tu sesión venció',
    descripcion: 'Ingresá de nuevo para seguir. Cuando lo hagas, volvés a la página donde estabas.',
  },
};

/**
 * Página de error: qué pasó y un camino de vuelta (lineamientos, secciones 3 y 4).
 * Es una página: ErrorPage pone el `<h1>` y, al montarse, le da el foco (con tabindex="-1") para que cambiar a
 * esta pantalla se anuncie y quien navega con teclado siga desde el título. No incluye el `<main>`: va dentro del
 * `<main>` de la página. Los enlaces son de react-router-dom: tiene que estar dentro de un Router.
 *
 * Props:
 * - `tipo`: qué pasó.
 *   - `'no-existe'` (404, por defecto): sugiere ir a Explorar y al inicio.
 *   - `'sin-permiso'` (403): ofrece volver al inicio o ingresar con otra cuenta.
 *   - `'sesion-vencida'` (401): lleva al login y dice que después se vuelve a la página de origen.
 * - `rutaIngreso`: href del login para `'sesion-vencida'` y `'sin-permiso'`. Por defecto `/ingresar`.
 *   Quien conecta la sesión (X-09) pasa acá la ruta ya armada con el origen, por ejemplo
 *   `/ingresar?volver=%2Fproyectos%2F7`. ErrorPage no guarda ni lee la sesión.
 * - `rutaExplorar`: href de Explorar proyectos. Por defecto `/proyectos`.
 * - `rutaInicio`: href del inicio. Por defecto `/`.
 * - `titulo`, `descripcion`: reemplazan el texto del tipo, para una pantalla concreta
 *   («No encontramos este proyecto»).
 * - `acciones`: `[{ texto, href }]`. Reemplaza los enlaces del tipo; el primero es el principal.
 * - `nivelTitulo`: 1 por defecto. Solo se cambia en /catalogo, donde la vista ya tiene su `<h1>`.
 * - `enfocar`: si es `false`, no se mueve el foco al montar. Por defecto `true`.
 * - `tituloRef`: ref opcional al encabezado, para que la pantalla gestione el foco ella misma.
 *
 * @example
 * <ErrorPage tipo="sesion-vencida" rutaIngreso="/ingresar?volver=%2Fmis-proyectos" />
 */
export default function ErrorPage({
  tipo = 'no-existe',
  rutaIngreso = '/ingresar',
  rutaExplorar = '/proyectos',
  rutaInicio = '/',
  titulo,
  descripcion,
  acciones,
  nivelTitulo = 1,
  enfocar = true,
  tituloRef,
}) {
  const refInterno = useRef(null);
  const ref = tituloRef ?? refInterno;
  const base = TIPOS[tipo] ?? TIPOS['no-existe'];
  const Encabezado = `h${Math.min(6, Math.max(1, nivelTitulo))}`;

  useEffect(() => {
    if (enfocar) ref.current?.focus();
  }, [enfocar, ref]);

  const porTipo = {
    'no-existe': [
      { texto: 'Explorar proyectos', href: rutaExplorar },
      { texto: 'Ir al inicio', href: rutaInicio },
    ],
    'sin-permiso': [
      { texto: 'Ir al inicio', href: rutaInicio },
      { texto: 'Ingresar con otra cuenta', href: rutaIngreso },
    ],
    'sesion-vencida': [
      { texto: 'Ingresar de nuevo', href: rutaIngreso },
      { texto: 'Ir al inicio', href: rutaInicio },
    ],
  };
  const enlaces = acciones ?? porTipo[TIPOS[tipo] ? tipo : 'no-existe'];

  return (
    <div className={styles.pagina}>
      <Encabezado ref={ref} tabIndex={-1} className={styles.titulo}>
        {titulo ?? base.titulo}
      </Encabezado>
      <p className={styles.descripcion}>{descripcion ?? base.descripcion}</p>
      {enlaces.length > 0 && (
        <div className={styles.acciones}>
          {enlaces.map(({ texto, href }, i) => (
            <Button
              key={`${href}-${texto}`}
              as={Link}
              to={href}
              variante={i === 0 ? 'principal' : 'contorno'}
            >
              {texto}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
