/**
 * Descubrimiento de las entradas de /catalogo (D19, N-108). Solo se carga en desarrollo y en los tests.
 *
 * CONTRATO de un archivo `*.catalogo.jsx` (en cualquier carpeta de src/, junto al componente o la pantalla):
 *
 *   // src/components/Button/Button.catalogo.jsx
 *   import Button from './Button.jsx';
 *
 *   export default {
 *     titulo: 'Button',                       // obligatorio: nombre que se ve en el índice y en el <h1>
 *     grupo: 'Componentes',                   // obligatorio: 'Fundamentos' | 'Componentes' | 'Pantallas'
 *     descripcion: 'Acción de la pantalla.',  // opcional: una línea debajo del título
 *     variantes: [                            // obligatorio: al menos una
 *       {
 *         nombre: 'Principal',                // obligatorio: es el <h2> de la variante; único dentro del archivo, también por su slug
 *         descripcion: 'Una por pantalla.',   // opcional
 *         render: () => <Button variante="principal">Guardar cambios</Button>,  // obligatorio
 *       },
 *     ],
 *   };
 *
 * Reglas:
 * - El id de la entrada sale del nombre del archivo, sin `.catalogo.jsx`, en minúsculas y con guiones:
 *   `Button.catalogo.jsx` → `button`, `ProjectCard.catalogo.jsx` → `project-card`. La URL es /catalogo/:id.
 *   Dos archivos con el mismo id son un error.
 * - El nombre de cada variante da el ancla (`slug(nombre)`: sin tildes ni mayúsculas): «Con ícono» y «Con icono» chocan
 *   y son un error.
 * - `render` se monta como un componente (<Render />): puede usar hooks y estado propio.
 * - La vista de cada entrada ya pone el <main>, el <h1> (titulo) y un <h2> por variante (nombre): el render no
 *   agrega encabezados de nivel 1 ni 2, ni un <main>.
 * - Una PANTALLA (grupo 'Pantallas') va dentro de <MuestraDePantalla> (MuestraDePantalla.jsx): le da su propio
 *   router, su propia caché, su sesión y sus handlers de MSW, y baja sus encabezados dos niveles (su <h1> se dibuja
 *   como <h3>) si la pantalla usa <Encabezado> o useNivelDeTitulo (enMuestra.js). Sin props extra en la pantalla.
 * - Si existe src/mocks/browser.js, /catalogo arranca el worker de MSW antes de mostrarse (ver cargar.js).
 */

export const GRUPOS = ['Fundamentos', 'Componentes', 'Pantallas'];

const archivos = import.meta.glob('../**/*.catalogo.jsx', { eager: true });

/** `../components/ProjectCard/ProjectCard.catalogo.jsx` → `project-card` */
export function idDesdeRuta(ruta) {
  const archivo = ruta
    .split('/')
    .pop()
    .replace(/\.catalogo\.jsx$/, '');
  return archivo
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/[\s_]+/g, '-')
    .toLowerCase();
}

/** «Escala tipográfica» → `escala-tipografica`: ancla de una variante dentro de su entrada. */
export function slug(texto) {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function validar(ruta, entrada) {
  const problemas = [];
  if (!entrada || typeof entrada !== 'object') problemas.push('no tiene export default');
  else {
    if (!entrada.titulo) problemas.push('falta titulo');
    if (!GRUPOS.includes(entrada.grupo))
      problemas.push(`grupo debe ser uno de ${GRUPOS.join(', ')}`);
    if (!Array.isArray(entrada.variantes) || entrada.variantes.length === 0)
      problemas.push('variantes debe tener al menos una');
    else
      entrada.variantes.forEach((variante, i) => {
        if (!variante.nombre) problemas.push(`a la variante ${i + 1} le falta nombre`);
        if (typeof variante.render !== 'function')
          problemas.push(`a la variante ${i + 1} le falta render`);
      });
    // El ancla de cada variante sale de slug(nombre): dos nombres con el mismo slug («Con ícono» y «Con icono»)
    // repetirían el id y las keys.
    const vistos = new Map();
    for (const variante of Array.isArray(entrada.variantes) ? entrada.variantes : []) {
      if (!variante?.nombre) continue;
      const ancla = slug(variante.nombre);
      if (vistos.has(ancla)) {
        problemas.push(
          `la variante «${variante.nombre}» repite el ancla «${ancla}» de «${vistos.get(ancla)}»`
        );
      } else vistos.set(ancla, variante.nombre);
    }
  }
  if (problemas.length) throw new Error(`${ruta}: ${problemas.join('; ')}`);
}

/** Arma la lista de entradas a partir de un mapa { ruta: módulo } como el de import.meta.glob. */
export function armarEntradas(modulos) {
  const porId = new Map();
  for (const [ruta, modulo] of Object.entries(modulos)) {
    const entrada = modulo.default;
    validar(ruta, entrada);
    const id = idDesdeRuta(ruta);
    if (porId.has(id)) throw new Error(`${ruta}: el id «${id}» ya lo usa ${porId.get(id).ruta}`);
    porId.set(id, { ...entrada, id, ruta });
  }
  return [...porId.values()].sort((a, b) => a.titulo.localeCompare(b.titulo, 'es'));
}

export const entradas = armarEntradas(archivos);

/** Grupos con al menos una entrada, en el orden de GRUPOS. */
export function agrupar(lista) {
  return GRUPOS.map((grupo) => ({
    grupo,
    entradas: lista.filter((entrada) => entrada.grupo === grupo),
  })).filter(({ entradas: delGrupo }) => delGrupo.length > 0);
}
