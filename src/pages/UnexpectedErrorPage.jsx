import { isRouteErrorResponse, useRouteError } from 'react-router-dom';
import ErrorPage from '../components/ErrorPage/ErrorPage.jsx';
import Layout from '../layout/Layout.jsx';
import { inicioDe } from '../layout/destinos.js';
import useTituloDocumento from '../layout/useTituloDocumento.js';
import { FRASES } from '../lib/errores.js';
import useSesion from '../sesion/useSesion.js';

const TITULO = 'Algo salió mal';

function Contenido() {
  const error = useRouteError();
  const { usuario } = useSesion();
  const noExiste = isRouteErrorResponse(error) && error.status === 404;
  useTituloDocumento(noExiste ? 'No encontramos esta página' : TITULO);

  if (noExiste) return <ErrorPage tipo="no-existe" rutaInicio={inicioDe(usuario?.rol)} />;
  return (
    <ErrorPage
      tipo="inesperado"
      titulo={TITULO}
      descripcion={FRASES.INESPERADO}
      acciones={[
        { texto: 'Ir al inicio', href: inicioDe(usuario?.rol) },
        { texto: 'Explorar proyectos', href: '/proyectos' },
      ]}
    />
  );
}

/**
 * Error inesperado al dibujar una página (lineamientos 5.2: sin jerga, sin códigos ni el stack). Es el
 * `errorElement` de la ruta del Layout y de /catalogo en src/rutas.jsx: reemplaza a la pantalla en inglés de
 * React Router cuando una página falla al dibujarse o cuando falla la carga perezosa de una ruta.
 *
 * - Dentro del marco (por defecto): dibuja el Layout con la cabecera y, con sesión, la cuenta y la barra inferior;
 *   ErrorPage va en su <main>. «Ir al inicio» lleva al inicio del rol (D28).
 * - `sinMarco`: para /catalogo, que va fuera del Layout: solo un <main> con ErrorPage.
 *
 * Usa ErrorPage con `tipo="inesperado"` y pasa el título, la frase (FRASES.INESPERADO de src/lib/errores.js) y
 * los enlaces, así no depende de que ErrorPage tenga ese tipo. Un 404 lanzado por una ruta muestra la 404.
 * Cualquier navegación (un enlace de la cabecera o del error) limpia el error.
 */
export default function UnexpectedErrorPage({ sinMarco = false }) {
  if (sinMarco) {
    return (
      <main id="contenido" tabIndex={-1} className="contenedor">
        <Contenido />
      </main>
    );
  }
  return (
    <Layout>
      <Contenido />
    </Layout>
  );
}
