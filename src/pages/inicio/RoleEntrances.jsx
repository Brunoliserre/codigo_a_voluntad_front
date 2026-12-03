import { Link } from 'react-router-dom';
import { useNivelDeTitulo } from '../../catalogo/enMuestra.js';
import Button from '../../components/Button/Button.jsx';
import { inicioDe } from '../../layout/destinos.js';
import { Rol } from '../../lib/enums.js';
import useSesion from '../../sesion/useSesion.js';
import LandingSection from './LandingSection.jsx';
import styles from './RoleEntrances.module.css';

/*
 * Textos de los dos carteles de rol (sin sesión). Voz neutra (D22): «Quiero colaborar», no «Soy colaboradora».
 * Cada paso dice algo que la plataforma hace hoy: perfil con habilidades, postulación a un perfil con búsqueda abierta
 * y lugar, equipo y avance por logros; y del lado del colectivo, registrar la organización, publicar el proyecto con
 * sus perfiles y cupos, elegir el equipo y cargar los logros.
 */
const CARTELES = [
  {
    clave: 'colaborar',
    titulo: 'Quiero colaborar',
    texto:
      'Sabés de front, back, diseño, datos o infraestructura y querés que tus horas le sirvan a tu comunidad.',
    pasos: [
      ['Armá tu perfil:', 'qué sabés hacer.'],
      ['Postulate', 'a un perfil con búsqueda abierta y lugar libre.'],
      ['Sumate al equipo', 'cuando te acepten y seguí el avance por logros.'],
    ],
    boton: 'Sumarme para colaborar',
    ruta: '/registro/colaboradora',
    variante: 'principal',
  },
  {
    clave: 'colectivo',
    titulo: 'Tengo un colectivo',
    texto:
      'Comedor, cooperativa, biblioteca, radio o asamblea: tienen un problema que el software puede ordenar.',
    pasos: [
      ['Registren la organización:', 'quiénes son y dónde están.'],
      ['Publiquen el proyecto:', 'qué perfiles buscan y cuántos lugares hay.'],
      ['Elijan el equipo', 'hasta completar el cupo y carguen los logros.'],
    ],
    boton: 'Sumar mi colectivo',
    ruta: '/registro/colectivo',
    variante: 'apoyo',
  },
];

/*
 * Qué se ve con sesión (D28): un solo acceso, a la sección donde cada rol tiene sus pendientes. La ruta sale de
 * inicioDe(rol) (src/layout/destinos.js), la misma a la que llega después de ingresar. Un rol que no está acá no
 * muestra la sección.
 */
const ACCESOS_CON_SESION = {
  [Rol.COLABORADORA]: {
    titulo: 'Tu actividad',
    texto: 'Mirá cómo van tus postulaciones y los proyectos en los que participás.',
    boton: 'Ir a Mis postulaciones',
  },
  [Rol.COLECTIVO]: {
    titulo: 'Tus proyectos',
    texto: 'Gestioná tus proyectos, los perfiles que buscan y las postulaciones que reciben.',
    boton: 'Ir a Mis proyectos',
  },
  [Rol.ADMIN]: {
    titulo: 'Administración',
    texto: 'Revisá los colectivos y las personas registradas, y sumá habilidades.',
    boton: 'Ir a Administración',
  },
};

function CartelDeRol({ cartel }) {
  const Titulo = `h${useNivelDeTitulo(3)}`;
  const clase = cartel.clave === 'colectivo' ? styles.cartelColectivo : styles.cartelColaboradora;
  return (
    <article className={`${styles.cartel} ${clase}`}>
      <Titulo className={styles.tituloCartel}>{cartel.titulo}</Titulo>
      <p className={styles.textoCartel}>{cartel.texto}</p>
      <ol className={styles.pasos}>
        {cartel.pasos.map(([destacado, resto]) => (
          <li key={destacado}>
            <span>
              <strong>{destacado}</strong> {resto}
            </span>
          </li>
        ))}
      </ol>
      <Button as={Link} to={cartel.ruta} variante={cartel.variante} className={styles.accion}>
        {cartel.boton}
      </Button>
    </article>
  );
}

/**
 * Accesos por rol de la portada (patrón de ecommerce: accesos por categoría).
 *
 * - Sin sesión: dos carteles, «Quiero colaborar» (lleva a /registro/colaboradora) y «Tengo un colectivo» (lleva a
 *   /registro/colectivo), cada uno con lo que pasa paso a paso. Dice cuándo se comparte el contacto (recién cuando el
 *   colectivo acepta la postulación: decisiones D5 a D7).
 * - Con sesión (D28): un solo acceso a la sección del rol con pendientes: Mi actividad / Postulaciones para la
 *   persona colaboradora, Mis proyectos para el colectivo y el panel de administración.
 *
 * Sin props: la sección es un <h2> y los carteles, <h3>; dentro de una muestra de /catalogo bajan dos niveles.
 */
export default function RoleEntrances() {
  const { usuario } = useSesion();

  if (!usuario) {
    return (
      <LandingSection
        titulo="Elegí por dónde entrar"
        nivel={2}
        bajada="Quienes colaboran comparten su contacto recién cuando el colectivo acepta su postulación."
      >
        <div className={styles.carteles}>
          {CARTELES.map((cartel) => (
            <CartelDeRol key={cartel.clave} cartel={cartel} />
          ))}
        </div>
      </LandingSection>
    );
  }

  const acceso = Object.hasOwn(ACCESOS_CON_SESION, usuario.rol)
    ? ACCESOS_CON_SESION[usuario.rol]
    : null;
  if (!acceso) return null;

  return (
    <LandingSection titulo={acceso.titulo} nivel={2} bajada={acceso.texto}>
      <Button as={Link} to={inicioDe(usuario.rol)} variante="principal">
        {acceso.boton}
      </Button>
    </LandingSection>
  );
}
