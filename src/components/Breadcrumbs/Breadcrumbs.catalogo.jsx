import Breadcrumbs from './Breadcrumbs.jsx';

// El catálogo ya corre dentro del router: los enlaces son reales.

export default {
  titulo: 'Breadcrumbs',
  grupo: 'Componentes',
  descripcion:
    'Migas de pan. Una navegación con lista ordenada: el último ítem es la página actual, no es enlace y lleva aria-current="page".',
  variantes: [
    {
      nombre: 'Dos niveles',
      descripcion: 'Página de proyecto: Explorar y el proyecto.',
      render: () => (
        <Breadcrumbs
          items={[
            { texto: 'Explorar proyectos', href: '/proyectos' },
            { texto: 'Registro de raciones y donaciones' },
          ]}
        />
      ),
    },
    {
      nombre: 'Tres niveles',
      descripcion: 'Gestión de un proyecto: Mis proyectos, el proyecto y la sección.',
      render: () => (
        <Breadcrumbs
          items={[
            { texto: 'Mis proyectos', href: '/mis-proyectos' },
            { texto: 'Registro de raciones y donaciones', href: '/mis-proyectos/7' },
            { texto: 'Postulaciones' },
          ]}
        />
      ),
    },
    {
      nombre: 'Un solo ítem',
      descripcion: 'No muestra nada: una sola miga no ayuda a ubicarse.',
      render: () => <Breadcrumbs items={[{ texto: 'Explorar proyectos' }]} />,
    },
    {
      nombre: 'Textos largos',
      descripcion: 'Para revisar que las migas pasen a otra línea en vez de desbordar a 320 px.',
      render: () => (
        <Breadcrumbs
          items={[
            { texto: 'Mis proyectos', href: '/mis-proyectos' },
            {
              texto: 'Sistema de registro de raciones, donaciones y turnos del comedor comunitario',
              href: '/mis-proyectos/7',
            },
            { texto: 'Postulaciones recibidas para el perfil de desarrollo back-end' },
          ]}
        />
      ),
    },
  ],
};
