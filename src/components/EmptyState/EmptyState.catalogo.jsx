import { Link } from 'react-router-dom';
import Button from '../Button/Button.jsx';
import EmptyState from './EmptyState.jsx';

export default {
  titulo: 'EmptyState',
  grupo: 'Componentes',
  descripcion:
    'Qué significa que no haya nada y qué se puede hacer. Las acciones entran por children: acá son Button con as={Link}: el principal primero y el de contorno después.',
  variantes: [
    {
      nombre: 'Con una acción',
      descripcion: 'El caso más común: dice qué pasa y deja un camino.',
      render: () => (
        <EmptyState
          titulo="Todavía no te postulaste a ningún proyecto"
          descripcion="Cuando te postules, vas a ver acá cómo va cada postulación."
        >
          <Button as={Link} variante="principal" to="/proyectos">
            Explorar proyectos
          </Button>
        </EmptyState>
      ),
    },
    {
      nombre: 'Con dos acciones',
      descripcion: 'Una principal y otra secundaria, como en una búsqueda sin resultados.',
      render: () => (
        <EmptyState
          titulo="No encontramos proyectos con esos filtros"
          descripcion="Probá con otra búsqueda, sacá algún perfil o buscá por una palabra más general."
        >
          <Button as={Link} variante="principal" to="/proyectos">
            Limpiar filtros
          </Button>
          <Button as={Link} variante="contorno" to="/">
            Volver al inicio
          </Button>
        </EmptyState>
      ),
    },
    {
      nombre: 'Sin acción',
      descripcion: 'Cuando no hay nada que hacer desde acá, solo se explica.',
      render: () => (
        <EmptyState
          titulo="Todavía no hay mensajes"
          descripcion="Los mensajes que te manden los colectivos aparecen en esta lista."
        />
      ),
    },
    {
      nombre: 'Solo título',
      render: () => <EmptyState titulo="Este perfil todavía no tiene habilidades cargadas" />,
    },
    {
      nombre: 'Dentro de una sección (h3)',
      descripcion: 'El nivel del encabezado se elige según dónde vaya: acá, debajo de un h2.',
      render: () => (
        <EmptyState
          nivel={3}
          titulo="Este proyecto todavía no tiene perfiles"
          descripcion="El colectivo todavía no cargó qué perfiles busca, así que por ahora no hay dónde postularse."
        >
          <Button as={Link} variante="principal" to="/proyectos">
            Explorar otros proyectos
          </Button>
        </EmptyState>
      ),
    },
    {
      nombre: 'Textos largos',
      descripcion: 'Para revisar que no desborde a 320 px ni con el texto al 200 %.',
      render: () => (
        <EmptyState
          titulo="Todavía no hay ninguna postulación recibida para el proyecto de registro de raciones y donaciones del comedor"
          descripcion="Cuando alguien se postule a uno de los perfiles que buscan, la postulación va a aparecer en esta lista con sus habilidades y la fecha en la que llegó, para que puedas revisarla con calma."
        >
          <Button as={Link} variante="principal" to="/proyectos">
            Explorar otros proyectos de la comunidad que buscan colaboradores
          </Button>
        </EmptyState>
      ),
    },
  ],
};
