import { useNivelDeTitulo } from './enMuestra.js';

/**
 * Un encabezado con el nivel que tiene en la app: <h1> a <h6>. Dentro de <MuestraDePantalla> baja dos niveles solo
 * (la convención está en enMuestra.js), así la pantalla no necesita una prop para verse en /catalogo.
 *
 * Props
 * - `nivel` 1 a 6 en la app (por defecto 1).
 * - `ref`, `id`, `tabIndex`, `className` y cualquier otro atributo pasan al encabezado (React 19: `ref` es una prop).
 *
 * @example
 *   <Encabezado nivel={1} ref={tituloRef} tabIndex={-1} id="titulo-lista">Explorar proyectos</Encabezado>
 */
export default function Encabezado({ nivel = 1, children, ...resto }) {
  const Etiqueta = `h${useNivelDeTitulo(nivel)}`;
  return <Etiqueta {...resto}>{children}</Etiqueta>;
}
