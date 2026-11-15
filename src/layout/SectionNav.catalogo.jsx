import SectionNav from './SectionNav.jsx';

export default {
  titulo: 'SectionNav',
  grupo: 'Componentes',
  descripcion:
    'Secciones de una pantalla: enlaces reales con aria-current, hasta 6 en fila y con scroll horizontal en el celular. Por rutas (Mi actividad, gestión de un proyecto) o por anclas (página de proyecto).',
  variantes: [
    {
      nombre: 'Por rutas',
      descripcion: 'Mi actividad: una ruta por sección. La actual va subrayada.',
      render: () => (
        <SectionNav
          etiqueta="Secciones de Mi actividad"
          rutaActual="/mi-actividad/postulaciones"
          items={[
            { texto: 'Mis postulaciones', ruta: '/mi-actividad/postulaciones' },
            { texto: 'Mis colaboraciones', ruta: '/mi-actividad/colaboraciones' },
          ]}
        />
      ),
    },
    {
      nombre: 'Con contador y textos largos',
      descripcion:
        'La gestión de un proyecto: 5 secciones. El contador se ve como número y se lee («Postulaciones, 4 pendientes»). A 320 px la fila se desliza.',
      render: () => (
        <SectionNav
          etiqueta="Secciones del proyecto"
          rutaActual="/mis-proyectos/7/equipo"
          items={[
            {
              texto: 'Postulaciones',
              ruta: '/mis-proyectos/7/postulaciones',
              contador: 4,
              textoContador: 'pendientes',
            },
            { texto: 'Perfiles y búsquedas', ruta: '/mis-proyectos/7/perfiles' },
            { texto: 'Equipo y contactos', ruta: '/mis-proyectos/7/equipo' },
            { texto: 'Avance y logros', ruta: '/mis-proyectos/7/avance' },
            { texto: 'Editar proyecto', ruta: '/mis-proyectos/7/editar' },
          ]}
        />
      ),
    },
    {
      nombre: 'Por anclas',
      descripcion:
        'Página de proyecto: en escritorio, índice de anclas fijo arriba; en el celular, pestañas que cambian el hash (#equipo) y dejan una entrada en el historial.',
      render: () => (
        <SectionNav
          modo="anclas"
          etiqueta="Secciones del proyecto"
          items={[
            { texto: 'Perfiles', id: 'perfiles' },
            { texto: 'Equipo', id: 'equipo' },
            { texto: 'Avance y logros', id: 'avance' },
          ]}
        />
      ),
    },
  ],
};
