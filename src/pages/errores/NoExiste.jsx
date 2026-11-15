import ErrorPage from '../../components/ErrorPage/ErrorPage.jsx';
import { inicioDe } from '../../layout/destinos.js';
import useSesion from '../../sesion/useSesion.js';
import TituloDePestana from './TituloDePestana.jsx';

/**
 * No existe (404, N-208). Lo usan la ruta comodín (src/pages/NotFoundPage.jsx) y cualquier pantalla cuyo recurso
 * no existe (un proyecto borrado, un id inválido). Dice qué pasó y ofrece dos caminos de vuelta: Explorar
 * proyectos y el inicio del rol (D28; sin sesión, la portada).
 *
 * Sobre ErrorPage (`tipo="no-existe"`): pone el <h1>, le da el foco al montarse y el título de la pestaña. Tiene
 * que ir dentro del <main> de la página y de un Router. No pide nada a la API.
 *
 * Props (todas opcionales)
 * - `titulo`, `descripcion`  para un recurso concreto: «No encontramos este proyecto».
 * - `acciones`               `[{ texto, href }]`: reemplaza los dos enlaces, por ejemplo «Volver a Mis proyectos».
 *                            El primero es el principal. Un camino de vuelta siempre tiene que quedar.
 * - `rutaInicio`             por defecto, el inicio del rol de la sesión. `rutaExplorar`: por defecto /proyectos.
 * - `tituloPestana`          por defecto, `titulo` o «No encontramos esta página». `null`: no toca la pestaña
 *                            (la pantalla que ya pone la suya).
 * - `nivelTitulo`, `enfocar` los de ErrorPage; solo /catalogo los cambia.
 *
 * @example
 *   if (error?.status === 404) return <NoExiste titulo="No encontramos este proyecto" />;
 */
export default function NoExiste({
  titulo,
  descripcion,
  acciones,
  rutaInicio,
  rutaExplorar,
  tituloPestana = titulo ?? 'No encontramos esta página',
  nivelTitulo,
  enfocar,
}) {
  const { usuario } = useSesion();
  return (
    <>
      <TituloDePestana titulo={tituloPestana} />
      <ErrorPage
        tipo="no-existe"
        titulo={titulo}
        descripcion={descripcion}
        acciones={acciones}
        rutaInicio={rutaInicio ?? inicioDe(usuario?.rol)}
        rutaExplorar={rutaExplorar}
        nivelTitulo={nivelTitulo}
        enfocar={enfocar}
      />
    </>
  );
}
