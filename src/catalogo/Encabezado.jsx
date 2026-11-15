import { nivelValido, useNivelDeTitulo } from './enMuestra.js';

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
  const real = useNivelDeTitulo(nivel);
  const Etiqueta = `h${real}`;
  // Dentro de una muestra el <h1> es un <h3>, pero tiene que VERSE como en la app: el tamaño lo da el nivel de la app
  // (base.css, [data-nivel-app]). En la app el atributo no se pone.
  const nivelApp = nivelValido(nivel);
  return (
    <Etiqueta data-nivel-app={real !== nivelApp ? nivelApp : undefined} {...resto}>
      {children}
    </Etiqueta>
  );
}
