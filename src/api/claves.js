/**
 * Claves de consulta de TanStack Query (N-200). Es el ÚNICO lugar donde se arman: los hooks de src/api las usan
 * para leer y para invalidar, y ninguna pantalla escribe una clave a mano.
 *
 * Son jerárquicas: cada clave empieza con la de su grupo, así que invalidar un prefijo alcanza a todas sus
 * variantes (cualquier filtro, página u orden, el detalle y los contadores).
 *
 *   claves.proyectos.todo()                         ['proyectos']
 *   claves.proyectos.listados()                     ['proyectos', 'listado']
 *   claves.proyectos.listado({ q: 'turnos' })       ['proyectos', 'listado', { q: 'turnos' }]
 *   claves.proyectos.detalle(id)                    ['proyectos', 'detalle', id]
 *   claves.proyectos.deColectivo(id, { estado })    ['proyectos', 'colectivo', id, { estado }]
 *   claves.colectivos.listado({ pagina: 2 })        ['colectivos', 'listado', { pagina: 2 }]
 *   claves.cifras.todo()                            ['cifras']                  ← GET /cifras de la portada
 *   claves.mensajes.deColaboradora(id)              ['mensajes', id]            ← lista y contador de no leídos
 *   claves.mensajes.listado(id, { leido: false })   ['mensajes', id, 'listado', { leido: false }]
 *   claves.mensajes.noLeidos(id)                    ['mensajes', id, 'noLeidos']
 *
 *   queryClient.invalidateQueries({ queryKey: claves.mensajes.deColaboradora(id) });  // lista y contador
 *
 * Las de la persona llevan su id (colaboradoraId): si cambia la sesión, no se mezclan los datos de una y de otra.
 * La consulta que va en la clave es la ya normalizada (src/api/consulta.js), así `{ q: undefined }` y `{}` son
 * la misma clave.
 */

export const claves = Object.freeze({
  proyectos: Object.freeze({
    todo: () => ['proyectos'],
    listados: () => ['proyectos', 'listado'],
    listado: (consulta = {}) => ['proyectos', 'listado', consulta],
    detalles: () => ['proyectos', 'detalle'],
    detalle: (id) => ['proyectos', 'detalle', id],
    deColectivo: (colectivoId, consulta = {}) => ['proyectos', 'colectivo', colectivoId, consulta],
  }),
  colaboradoras: Object.freeze({
    todo: () => ['colaboradoras'],
    total: () => ['colaboradoras', 'total'],
    listados: () => ['colaboradoras', 'listado'],
    listado: (consulta = {}) => ['colaboradoras', 'listado', consulta],
    detalle: (id) => ['colaboradoras', 'detalle', id],
    contactos: () => ['colaboradoras', 'contacto'],
    contacto: (id) => ['colaboradoras', 'contacto', id],
  }),
  colectivos: Object.freeze({
    todo: () => ['colectivos'],
    listados: () => ['colectivos', 'listado'],
    listado: (consulta = {}) => ['colectivos', 'listado', consulta],
    detalle: (id) => ['colectivos', 'detalle', id],
  }),
  postulaciones: Object.freeze({
    todo: () => ['postulaciones'],
    deColaboradora: (colaboradoraId) => ['postulaciones', colaboradoraId],
    listado: (colaboradoraId, consulta = {}) => [
      'postulaciones',
      colaboradoraId,
      'listado',
      consulta,
    ],
    todasDeColaboradora: (colaboradoraId) => ['postulaciones', colaboradoraId, 'todas'],
    delProyecto: (proyectoId) => ['postulaciones', 'proyecto', proyectoId],
  }),
  catalogos: Object.freeze({
    habilidades: () => ['catalogos', 'habilidades'],
    provincias: () => ['catalogos', 'provincias'],
    localidades: (provinciaId) => ['catalogos', 'localidades', provinciaId],
  }),
  cifras: Object.freeze({
    todo: () => ['cifras'],
  }),
  mensajes: Object.freeze({
    todo: () => ['mensajes'],
    deColaboradora: (colaboradoraId) => ['mensajes', colaboradoraId],
    listado: (colaboradoraId, consulta = {}) => ['mensajes', colaboradoraId, 'listado', consulta],
    noLeidos: (colaboradoraId) => ['mensajes', colaboradoraId, 'noLeidos'],
  }),
});
