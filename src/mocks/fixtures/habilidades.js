import { ID } from './ids.js';

/** Habilidades: `codigo` en snake case sin tildes, como lo genera el backend a partir del título. */
export const habilidades = [
  {
    id: ID.habilidad.react,
    titulo: 'Desarrollo web con React',
    codigo: 'desarrollo_web_con_react',
    descripcion: 'Interfaces web con React y componentes reutilizables',
  },
  {
    id: ID.habilidad.node,
    titulo: 'Desarrollo backend con Node',
    codigo: 'desarrollo_backend_con_node',
    descripcion: 'APIs REST con Node.js y Express',
  },
  {
    id: ID.habilidad.uxUi,
    titulo: 'Diseño UX/UI',
    codigo: 'diseno_ux_ui',
    descripcion: 'Investigación, flujos y diseño de interfaces',
  },
  {
    id: ID.habilidad.testing,
    titulo: 'Testing automatizado',
    codigo: 'testing_automatizado',
    descripcion: 'Pruebas unitarias, de integración y de punta a punta',
  },
  {
    id: ID.habilidad.baseDeDatos,
    titulo: 'Bases de datos',
    codigo: 'bases_de_datos',
    descripcion: 'Modelado y consultas en bases relacionales y documentales',
  },
  {
    id: ID.habilidad.devops,
    titulo: 'DevOps y despliegue',
    codigo: 'devops_y_despliegue',
    descripcion: 'Integración continua, contenedores y publicación',
  },
  {
    id: ID.habilidad.accesibilidad,
    titulo: 'Accesibilidad web',
    codigo: 'accesibilidad_web',
    descripcion: 'Revisión y mejora de la accesibilidad según WCAG',
  },
  {
    id: ID.habilidad.datos,
    titulo: 'Análisis de datos',
    codigo: 'analisis_de_datos',
    descripcion: 'Limpieza, análisis y visualización de datos',
  },
  {
    id: ID.habilidad.mobile,
    titulo: 'Desarrollo móvil',
    codigo: 'desarrollo_movil',
    descripcion: 'Aplicaciones para Android e iOS',
  },
  {
    id: ID.habilidad.documentacion,
    titulo: 'Documentación técnica',
    codigo: 'documentacion_tecnica',
    descripcion: 'Guías, manuales y documentación de APIs',
  },
];
