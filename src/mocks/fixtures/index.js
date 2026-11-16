/**
 * El único juego de fixtures de la app (N-109). Lo usan los tests (Vitest) y las vistas de /catalogo (MSW en el
 * navegador) a través de los mismos handlers: nadie define datos de prueba por su cuenta.
 *
 * Son datos de solo lectura. Los handlers trabajan sobre una copia (ver ../estado.js) para que un POST, un
 * PATCH o un DELETE de un test no cambie lo que ve el siguiente.
 */
export { ID } from './ids.js';
export { provincias, localidadesPorProvincia } from './ubicaciones.js';
export { habilidades } from './habilidades.js';
export { colectivos } from './colectivos.js';
export { proyectos } from './proyectos.js';
export { colaboradoras } from './colaboradoras.js';
export { colaboraciones } from './colaboraciones.js';
export { mensajes } from './mensajes.js';
export { usuarios, CLAVE_DE_PRUEBA, USUARIO_POR_CLAVE } from './usuarios.js';
