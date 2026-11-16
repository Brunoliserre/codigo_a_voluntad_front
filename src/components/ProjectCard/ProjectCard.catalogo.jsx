import { ID } from '../../mocks/fixtures/index.js';
import { db } from '../../mocks/estado.js';
import { proyectoDTO } from '../../mocks/serializadores.js';
import ProjectCard from './ProjectCard.jsx';
import styles from './ProjectCard.catalogo.module.css';

// Los proyectos salen de los fixtures pasados por el mismo serializador que usan los handlers de MSW: es la
// forma exacta de GET /api/proyectos (contrato final, X-04).
const proyecto = (id) => proyectoDTO(db.proyectos.find((p) => p.id === id));

const conBusqueda = proyecto(ID.proyecto.turnos);
const sinBusqueda = proyecto(ID.proyecto.catalogoBibliotecas);
const finalizado = proyecto(ID.proyecto.portalCooperativas);
const pausado = proyecto(ID.proyecto.calidadDelAgua);
const nacional = proyecto(ID.proyecto.feriaVendimia);

// Cupo lleno: el proyecto de turnos con solo su perfil de back-end, que ya tiene su único lugar ocupado.
const cupoLleno = {
  ...conBusqueda,
  perfiles: conBusqueda.perfiles.filter((p) => p.id === ID.perfil.turnosBackend),
};

const largo = {
  ...proyecto(ID.proyecto.mapaHuertas),
  titulo:
    'Mapa colaborativo de huertas comunitarias, ferias agroecológicas y puntos de intercambio de semillas de las sierras',
  colectivo: {
    ...proyecto(ID.proyecto.mapaHuertas).colectivo,
    nombre:
      'Red de Huertas Comunitarias, Escuelas Agrotécnicas y Productoras Familiares del Valle de Paravachasca',
  },
};

export default {
  titulo: 'ProjectCard',
  grupo: 'Componentes',
  descripcion:
    'Tarjeta de proyecto: un tema por tarjeta y el título como único enlace. Toda la tarjeta se toca (enlace estirado) y con Tab hay una sola parada.',
  variantes: [
    {
      nombre: 'Con postulaciones pendientes (Mis proyectos)',
      descripcion:
        'El colectivo dueño recibe `pendientes`: «3 postulaciones pendientes», «1 postulación pendiente» o «Sin pendientes». Sin el campo, la tarjeta no dice nada.',
      render: () => (
        <div className={styles.columna}>
          <ProjectCard proyecto={conBusqueda} pendientes={3} />
          <ProjectCard proyecto={nacional} pendientes={1} />
          <ProjectCard proyecto={finalizado} pendientes={0} />
        </div>
      ),
    },
    {
      nombre: 'Activo con búsqueda abierta',
      descripcion:
        'Bajo «Perfiles y cupos», cada perfil dice el suyo con CupoChip: uno con lugar, uno completo y uno sin límite de lugares.',
      render: () => (
        <div className={styles.columna}>
          <ProjectCard proyecto={conBusqueda} />
        </div>
      ),
    },
    {
      nombre: 'Sin búsqueda',
      descripcion: 'Activo, con la convocatoria cerrada: no hay cupos y se dice por qué.',
      render: () => (
        <div className={styles.columna}>
          <ProjectCard proyecto={sinBusqueda} />
        </div>
      ),
    },
    {
      nombre: 'Cupo lleno',
      descripcion: 'La búsqueda sigue abierta, pero todos los perfiles están completos.',
      render: () => (
        <div className={styles.columna}>
          <ProjectCard proyecto={cupoLleno} />
        </div>
      ),
    },
    {
      nombre: 'Finalizado',
      render: () => (
        <div className={styles.columna}>
          <ProjectCard proyecto={finalizado} />
        </div>
      ),
    },
    {
      nombre: 'Pausado y de alcance nacional',
      descripcion: 'Un proyecto pausado y uno de un colectivo sin ubicación (alcance nacional).',
      render: () => (
        <ul className={styles.grilla}>
          <li>
            <ProjectCard proyecto={pausado} />
          </li>
          <li>
            <ProjectCard proyecto={nacional} />
          </li>
        </ul>
      ),
    },
    {
      nombre: 'Título y colectivo muy largos',
      descripcion: 'A 320 px el texto se parte en líneas y nada desborda.',
      render: () => (
        <div className={styles.columna}>
          <ProjectCard proyecto={largo} />
        </div>
      ),
    },
    {
      nombre: 'En Mis proyectos',
      descripcion:
        'Con `enlace`, el título lleva a la gestión del proyecto (/mis-proyectos/:id/postulaciones) en lugar de la página pública.',
      render: () => (
        <div className={styles.columna}>
          <ProjectCard
            proyecto={conBusqueda}
            enlace={`/mis-proyectos/${conBusqueda.id}/postulaciones`}
          />
        </div>
      ),
    },
    {
      nombre: 'En una grilla',
      descripcion: 'Como en Explorar: una <ul> con un <li> por tarjeta.',
      render: () => (
        <ul className={styles.grilla}>
          {[conBusqueda, sinBusqueda, finalizado].map((p) => (
            <li key={p.id}>
              <ProjectCard proyecto={p} />
            </li>
          ))}
        </ul>
      ),
    },
  ],
};
