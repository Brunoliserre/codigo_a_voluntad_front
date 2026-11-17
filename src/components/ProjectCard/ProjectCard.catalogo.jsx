import { ID } from '../../mocks/fixtures/index.js';
import { db } from '../../mocks/estado.js';
import { proyectoDTO } from '../../mocks/serializadores.js';
import ProjectCard, { ListaDeProyectos } from './ProjectCard.jsx';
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

// Cuatro perfiles que buscan gente (copias de los de interfaz y de diseño con otros nombres) y uno con la búsqueda
// cerrada: la tarjeta muestra dos y «… y 2 perfiles más»; el cerrado no cuenta.
const sinLimite = conBusqueda.perfiles.find((p) => p.cupo === null);
const frontend = conBusqueda.perfiles.find((p) => p.cupo === 2);
const muchosPerfiles = {
  ...conBusqueda,
  perfiles: [
    frontend,
    sinLimite,
    { ...sinLimite, id: 'catalogo-perfil-3', descripcion: 'Pruebas con familias usuarias' },
    {
      ...frontend,
      id: 'catalogo-perfil-4',
      descripcion: 'Documentación para el comedor',
      habilidadesRequeridas: [],
    },
    {
      ...sinLimite,
      id: 'catalogo-perfil-5',
      descripcion: 'Perfil con la búsqueda cerrada',
      busquedaAbierta: false,
      aceptaPostulaciones: false,
    },
  ],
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
        'Bajo «Perfiles que buscan gente», solo los perfiles que reciben postulaciones y tienen lugar: nombre y cupo corto («1 libre», «sin límite») y, debajo, lo que pide. El perfil completo no se lista ni suma sus habilidades; el cupo largo queda en la página del proyecto.',
      render: () => (
        <div className={styles.columna}>
          <ProjectCard proyecto={conBusqueda} />
        </div>
      ),
    },
    {
      nombre: 'Más de dos perfiles que buscan gente',
      descripcion:
        'Cuatro perfiles abiertos y uno con la búsqueda cerrada: van dos y «… y 2 perfiles más». El cerrado no cuenta.',
      render: () => (
        <div className={styles.columna}>
          <ProjectCard proyecto={muchosPerfiles} />
        </div>
      ),
    },
    {
      nombre: 'Sin búsqueda',
      descripcion:
        'Activo, con la convocatoria cerrada: las habilidades van bajo «Habilidades» (no «que busca») y se dice por qué no recibe postulaciones.',
      render: () => (
        <div className={styles.columna}>
          <ProjectCard proyecto={sinBusqueda} />
        </div>
      ),
    },
    {
      nombre: 'Cupo lleno',
      descripcion:
        'La búsqueda sigue abierta, pero todos los perfiles están completos: no hay perfiles que buscan gente y se dice en palabras.',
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
        <ListaDeProyectos className={styles.grilla}>
          <li>
            <ProjectCard proyecto={pausado} />
          </li>
          <li>
            <ProjectCard proyecto={nacional} />
          </li>
        </ListaDeProyectos>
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
      descripcion:
        'Como en Explorar: `ListaDeProyectos` (la <ul>, con la grilla de la pantalla en `className`) y un <li> por tarjeta. En cada fila, «Perfiles que buscan gente» (o «Habilidades») y el avance empiezan a la misma altura aunque el título, la ubicación o la descripción ocupen distinta cantidad de líneas.',
      render: () => (
        <ListaDeProyectos className={styles.grilla}>
          {[conBusqueda, sinBusqueda, finalizado].map((p) => (
            <li key={p.id}>
              <ProjectCard proyecto={p} />
            </li>
          ))}
        </ListaDeProyectos>
      ),
    },
  ],
};
