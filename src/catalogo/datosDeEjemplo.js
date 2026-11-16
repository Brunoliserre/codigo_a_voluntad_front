import { claves } from '../api/claves.js';
import { consultaDeProyectos } from '../api/proyectos.js';
import { paginar } from '../mocks/respuestas.js';
import { ponerDatos } from './estadosDeConsulta.js';

// Estados de PantallaDeEjemplo.jsx para su entrada del catálogo y su test.

export const LIMITE_DE_EJEMPLO = 4;

/** La clave que pide la pantalla en la página `pagina` (la misma que arma useProyectos). */
export const claveDeEjemplo = (pagina = 1) =>
  claves.proyectos.listado(consultaDeProyectos({ pagina, limite: LIMITE_DE_EJEMPLO }));

/** `preparar` que deja en la caché TODAS las páginas de `lista`: cambiar de página tampoco sale a la red. */
export function prepararLista(lista) {
  return (client) => {
    const paginas = Math.max(1, Math.ceil(lista.length / LIMITE_DE_EJEMPLO));
    for (let pagina = 1; pagina <= paginas; pagina += 1) {
      ponerDatos(
        client,
        claveDeEjemplo(pagina),
        paginar(lista, { pagina, limite: LIMITE_DE_EJEMPLO })
      );
    }
  };
}
