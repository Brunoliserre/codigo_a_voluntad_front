import Banner from '../../components/Banner/Banner.jsx';
import Skeleton from '../../components/Skeleton/Skeleton.jsx';
import { useTotalDeColaboradoras } from '../../api/colaboradoras.js';
import { useTotalDeProyectos } from '../../api/proyectos.js';
import { numero, plural } from '../../lib/formato.js';
import { fraseDeLaPortada } from './fraseDeLaPortada.js';
import LandingSection from './LandingSection.jsx';
import styles from './PlatformFigures.module.css';

// «312 personas registradas para colaborar» (D22: voz neutra, sin «colaboradoras»; D23: el nombre de la cifra)
const personasRegistradas = (cantidad) =>
  `${plural(cantidad, 'persona registrada', 'personas registradas')} para colaborar`;

/**
 * Cifras de la plataforma (D23). Salen del `total` de los listados públicos que ya existen, con «al día de hoy»:
 *   · proyectos                              GET /proyectos?limite=1     (useTotalDeProyectos, todos los estados)
 *   · personas registradas para colaborar    GET /colaboradoras?limite=1 (useTotalDeColaboradoras)
 * Ninguna cifra se escribe a mano ni se calcula en el front. Cada una se dibuja apenas llega: si una falla, la otra
 * se ve igual y el aviso de error dice cuál faltó (lineamientos 5.2, punto 10: toda cifra lleva período y fuente).
 *
 * Estados: cargando (Skeleton), con datos, error (Banner con «Reintentar»; la API puede responder 403 o 404 y la
 * frase sale de `error.frase`). Una cifra en cero es un dato real y se muestra: «0 proyectos».
 *
 * Sin props: el encabezado (oculto) de la sección es un <h2>; dentro de una muestra de /catalogo baja solo.
 */
export default function PlatformFigures() {
  const proyectos = useTotalDeProyectos();
  const personas = useTotalDeColaboradoras();

  const cifras = [
    { clave: 'proyectos', consulta: proyectos, rotulo: (n) => plural(n, 'proyecto') },
    { clave: 'personas', consulta: personas, rotulo: personasRegistradas },
  ].filter(({ consulta }) => consulta.data !== undefined);
  const fallidas = [proyectos, personas].filter((c) => c.isError && c.data === undefined);
  const cargando = [proyectos, personas].some((c) => c.isPending);

  return (
    <LandingSection titulo="Cifras de la plataforma, al día de hoy" nivel={2} tituloOculto>
      <Skeleton cargando={cargando} etiqueta="Cargando cifras…" forma="lineas" cantidad={2}>
        {cifras.length > 0 && (
          <>
            <ul className={styles.cifras}>
              {cifras.map(({ clave, consulta, rotulo }) => (
                <li key={clave} className={styles.cifra}>
                  <span className={styles.valor}>{numero(consulta.data)}</span>
                  <span className={styles.rotulo}>{rotulo(consulta.data)}</span>
                </li>
              ))}
            </ul>
            <p className={styles.nota}>Al día de hoy, según los registros de la plataforma.</p>
          </>
        )}
        {fallidas.length > 0 && (
          <div className={styles.aviso}>
            <Banner
              titulo={
                cifras.length > 0
                  ? 'No pudimos cargar una de las cifras'
                  : 'No pudimos cargar las cifras'
              }
              onReintentar={() => fallidas.forEach((consulta) => consulta.refetch())}
              reintentando={fallidas.some((consulta) => consulta.isFetching)}
            >
              {fraseDeLaPortada(fallidas[0].error)}
            </Banner>
          </div>
        )}
      </Skeleton>
    </LandingSection>
  );
}
