import Skeleton from '../../components/Skeleton/Skeleton.jsx';
import { useCifras } from '../../api/cifras.js';
import { numero, plural } from '../../lib/formato.js';
import LandingSection from './LandingSection.jsx';
import styles from './PlatformFigures.module.css';

// «312 personas registradas para colaborar» (D22: voz neutra, sin «colaboradoras»)
const personasRegistradas = (cantidad) =>
  `${plural(cantidad, 'persona registrada', 'personas registradas')} para colaborar`;

// Una por cada campo de GET /cifras (cifras_respuesta del OpenAPI), con un rótulo que no dice más que el campo:
//   proyectosActivos  «Proyectos en estado ACTIVO»
//   colectivos        «Colectivos registrados»
//   colaboradoras     «Personas registradas para colaborar»
//   colaboraciones    «Colaboraciones aceptadas o finalizadas», sin las postulaciones pendientes, rechazadas ni canceladas
const CIFRAS = Object.freeze([
  {
    campo: 'proyectosActivos',
    rotulo: (n) => plural(n, 'proyecto activo', 'proyectos activos'),
  },
  { campo: 'colectivos', rotulo: (n) => plural(n, 'colectivo') },
  { campo: 'colaboradoras', rotulo: personasRegistradas },
  {
    campo: 'colaboraciones',
    rotulo: (n) =>
      plural(n, 'colaboración aceptada o finalizada', 'colaboraciones aceptadas o finalizadas'),
  },
]);

/**
 * Cifras de la plataforma (N-402). Salen de GET /cifras (useCifras, src/api/cifras.js), el endpoint público del
 * backend (X-12): reemplazan a las derivadas de los totales de los listados (D23). Llevan período y fuente (lineamientos 5.2,
 * punto 10): «Al día de hoy, según los registros de la plataforma».
 *
 * Estados:
 *   · cargando: el esqueleto de siempre (aparece si la espera pasa de 300 ms);
 *   · con datos: las cuatro cifras. Una cifra en cero es un dato real y se muestra («0 colectivos»);
 *   · error (de red, 403, 404…): la sección NO se muestra, ni el título ni un aviso. Una portada sin cifras sigue
 *     siendo una portada entera, y un aviso de error ahí le pediría a quien llega por primera vez algo que no
 *     puede arreglar. Si ya había cifras y un nuevo pedido falla, se siguen viendo las que había.
 *
 * Sin props: el encabezado (oculto) de la sección es un <h2>; dentro de una muestra de /catalogo baja solo.
 */
export default function PlatformFigures() {
  const { data, isPending } = useCifras();

  if (!isPending && data === undefined) return null;

  return (
    <LandingSection titulo="Cifras de la plataforma, al día de hoy" nivel={2} tituloOculto>
      <Skeleton cargando={isPending} etiqueta="Cargando cifras…" forma="lineas" cantidad={2}>
        {data !== undefined && (
          <>
            <ul className={styles.cifras}>
              {CIFRAS.map(({ campo, rotulo }) => (
                <li key={campo} className={styles.cifra}>
                  <span className={styles.valor}>{numero(data[campo])}</span>
                  <span className={styles.rotulo}>{rotulo(data[campo])}</span>
                </li>
              ))}
            </ul>
            <p className={styles.nota}>
              Al día de hoy, según los registros de la plataforma. Las colaboraciones no incluyen
              las postulaciones pendientes, rechazadas ni canceladas.
            </p>
          </>
        )}
      </Skeleton>
    </LandingSection>
  );
}
