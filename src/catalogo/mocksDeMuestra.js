import { getResponse, http } from 'msw';

/**
 * Handlers de MSW de una muestra de /catalogo, con alta y baja por muestra. Lo usa <MuestraDePantalla handlers={…}>;
 * no hace falta llamarlo a mano.
 *
 * El problema: hay un solo worker de MSW (src/mocks/browser.js; en Vitest, el server de src/mocks/server.js) y
 * `worker.use(...)` acumula handlers hasta un `resetHandlers()`, que además reinicia los datos y la sesión simulada
 * de todas las muestras. No hay una forma de sacar solo los handlers de una variante.
 *
 * La solución: un ÚNICO handler despachante (`/api/*`) que se antepone una vez y le pregunta a los handlers de las
 * muestras montadas, de la última montada a la primera. Si ninguno responde, el pedido sigue al handler de base
 * (los fixtures). Al desmontarse una muestra, sus handlers salen de la lista y el worker queda como estaba.
 *
 * Lo que esto NO aísla (sigue siendo global): dos muestras montadas a la vez con handlers para la MISMA ruta (gana la
 * última montada), y la sesión simulada de `entrarComo`. Para eso, cada variante usa ids propios en sus rutas, o
 * precarga la caché sin red (estadosDeConsulta.js).
 *
 * En el navegador espera a que /catalogo haya arrancado el worker (cargar.js); en Vitest usa el server, que ya
 * escucha (src/test/setup.js). Los dos se cargan al momento: un import arriba rompería Vitest (msw/browser no anda
 * en jsdom) y haría un ciclo con cargar.js → Catalog.jsx → entradas.js → los *.catalogo.jsx.
 */

/** @type {Array<{ handlers: import('msw').RequestHandler[] }>} */
const montadas = [];

const despachante = http.all('/api/*', async ({ request }) => {
  for (let i = montadas.length - 1; i >= 0; i -= 1) {
    // Una copia por intento: un handler que lee el cuerpo no se lo consume al siguiente ni al de base
    const respuesta = await getResponse(montadas[i].handlers, request.clone());
    if (respuesta) return respuesta;
  }
  return undefined;
});

/** El server de Vitest o el worker del navegador, ya activos. */
async function mocksActivos() {
  if (import.meta.env.MODE === 'test') {
    return (await import('../mocks/server.js')).server;
  }
  const { mocks } = await import('./cargar.js');
  await mocks.arrancar();
  return (await import('../mocks/browser.js')).worker;
}

/**
 * Da de alta los handlers de una muestra. Devuelve la función que los da de baja.
 * Un `resetHandlers()` (en Vitest, entre test y test) saca el despachante: el próximo alta lo vuelve a poner.
 * @param {import('msw').RequestHandler[]} handlers
 * @returns {Promise<() => void>}
 */
export async function registrarHandlers(handlers) {
  const mocks = await mocksActivos();
  if (!mocks.listHandlers().includes(despachante)) mocks.use(despachante);
  const registro = { handlers };
  montadas.push(registro);
  return () => {
    const indice = montadas.indexOf(registro);
    if (indice >= 0) montadas.splice(indice, 1);
  };
}

/** Cuántas muestras tienen handlers dados de alta (para los tests). */
export const muestrasConHandlers = () => montadas.length;
