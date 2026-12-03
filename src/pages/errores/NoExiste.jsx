import { useEnMuestra, useNivelDeTitulo } from '../../catalogo/enMuestra.js';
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
 * que ir dentro del <main> de la página y de un Router. No pide nada a la API. En una muestra de /catalogo baja
 * el título a <h3>, no mueve el foco ni toca la pestaña (src/catalogo/enMuestra.js).
 *
 * Props (todas opcionales)
 * - `recurso`                lo que no se encontró, con su demostrativo («este proyecto»): arma el título y el
 *                            texto de ErrorPage («No encontramos este proyecto»).
 * - `titulo`, `descripcion`  reemplazan los de `recurso`, para un caso que no entra en la plantilla.
 * - `acciones`               `[{ texto, href }]`: reemplaza los dos enlaces, por ejemplo «Volver a Mis proyectos».
 *                            El primero es el principal. Un camino de vuelta siempre tiene que quedar.
 * - `rutaInicio`             por defecto, el inicio del rol de la sesión. `rutaExplorar`: por defecto /proyectos.
 * - `tituloPestana`          por defecto, el título que se ve («No encontramos esta página» si no hay `titulo` ni
 *                            `recurso`). `null`: no toca la pestaña (la pantalla que ya pone la suya).
 * - `nivelTitulo`            el nivel del título en la app, 1 por defecto (dentro de una sección, el que le toque).
 *                            En una muestra baja dos solo.
 * - `enfocar`                `false`: no mueve el foco al montarse (en una muestra nunca lo mueve).
 * - `sinEncabezado`          el título va en un párrafo destacado (ErrorPage): para una pantalla que ya tiene su
 *                            <h1> encima.
 *
 * @example
 *   if (error?.status === 404) return <NoExiste titulo="No encontramos este proyecto" />;
 */
export default function NoExiste({
  recurso,
  titulo,
  descripcion,
  acciones,
  rutaInicio,
  rutaExplorar,
  tituloPestana,
  nivelTitulo = 1,
  enfocar = true,
  sinEncabezado = false,
}) {
  const { usuario } = useSesion();
  const enMuestra = useEnMuestra();
  const nivel = useNivelDeTitulo(nivelTitulo);
  const visible = titulo ?? (recurso ? `No encontramos ${recurso}` : 'No encontramos esta página');
  return (
    <>
      <TituloDePestana titulo={tituloPestana === undefined ? visible : tituloPestana} />
      <ErrorPage
        tipo="no-existe"
        recurso={recurso}
        titulo={titulo}
        descripcion={descripcion}
        acciones={acciones}
        rutaInicio={rutaInicio ?? inicioDe(usuario?.rol)}
        rutaExplorar={rutaExplorar}
        nivelTitulo={nivel}
        sinEncabezado={sinEncabezado}
        enfocar={enfocar && !enMuestra}
      />
    </>
  );
}
