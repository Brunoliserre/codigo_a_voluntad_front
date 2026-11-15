import { useEnMuestra, useNivelDeTitulo } from '../../catalogo/enMuestra.js';
import ErrorPage from '../../components/ErrorPage/ErrorPage.jsx';
import { inicioDe } from '../../layout/destinos.js';
import useSesion from '../../sesion/useSesion.js';
import TituloDePestana from './TituloDePestana.jsx';

/**
 * Sin permiso (403, N-208). No tiene ruta: reemplaza a la pantalla sin cambiar la URL (mapa del sitio). Lo usa
 * RutaPrivada cuando el rol no puede ver la ruta (X-09, Tomás) y cualquier pantalla cuyo pedido responde 403 (el
 * bloque de un contacto restringido NO va acá: falla solo ese bloque, decisión 53).
 *
 * Dice qué pasó y ofrece dos caminos de vuelta: el inicio del rol de la sesión (D28) e ingresar con otra cuenta.
 *
 * Sobre ErrorPage (`tipo="sin-permiso"`): pone el <h1>, le da el foco al montarse y el título de la pestaña. Tiene
 * que ir dentro del <main> de la página y de un Router. No pide nada a la API. En una muestra de /catalogo baja
 * el título a <h3>, no mueve el foco ni toca la pestaña (src/catalogo/enMuestra.js).
 *
 * Props (todas opcionales)
 * - `titulo`, `descripcion`  para una pantalla concreta.
 * - `acciones`               `[{ texto, href }]`: reemplaza los dos enlaces. Un camino de vuelta siempre tiene
 *                            que quedar.
 * - `recurso`                lo que no se puede ver, con su demostrativo («este proyecto»): «No tenés permiso para
 *                            ver este proyecto». `titulo` y `descripcion` lo reemplazan.
 * - `nivelTitulo`, `enfocar`, `sinEncabezado`  como en NoExiste: nivel en la app (1), `false` para no mover el
 *                            foco, título en un párrafo bajo el <h1> de la pantalla.
 * - `rutaInicio`             por defecto, el inicio del rol de la sesión. `rutaIngreso`: por defecto /ingresar.
 * - `tituloPestana`          por defecto, «Sin permiso». `null`: no toca la pestaña. Si la pantalla ya pone la
 *                            suya con useTituloDocumento, pasá `null`: el de la pantalla, que está más arriba en
 *                            el árbol, se aplicaría después y taparía este.
 *
 * @example
 *   if (error?.status === 403) return <SinPermiso />;
 */
export default function SinPermiso({
  recurso,
  titulo,
  descripcion,
  acciones,
  rutaInicio,
  rutaIngreso,
  tituloPestana = 'Sin permiso',
  nivelTitulo = 1,
  enfocar = true,
  sinEncabezado = false,
}) {
  const { usuario } = useSesion();
  const enMuestra = useEnMuestra();
  const nivel = useNivelDeTitulo(nivelTitulo);
  return (
    <>
      <TituloDePestana titulo={tituloPestana} />
      <ErrorPage
        tipo="sin-permiso"
        recurso={recurso}
        titulo={titulo}
        descripcion={descripcion}
        acciones={acciones}
        rutaInicio={rutaInicio ?? inicioDe(usuario?.rol)}
        rutaIngreso={rutaIngreso}
        nivelTitulo={nivel}
        sinEncabezado={sinEncabezado}
        enfocar={enfocar && !enMuestra}
      />
    </>
  );
}
