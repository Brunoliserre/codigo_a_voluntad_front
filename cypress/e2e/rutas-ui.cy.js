/* global cy, Cypress, describe, it, before, after, expect */

/**
 * Chequeo automático de UI sobre TODAS las rutas de la app (N-302). Es el de /catalogo (N-110, catalogo-ui.cy.js)
 * extendido a las rutas de src/rutas.jsx, con los datos de la seed de demo del backend.
 *
 * Qué hace: para cada ruta (con la sesión de una cuenta de su rol, si es privada), ancho y tema, verifica lo mismo
 * que N-110 con los mismos chequeos (cypress/support/chequeosUi.js):
 *   1. axe: ninguna violación de impacto serious ni critical (incluye el contraste).
 *   2. Sin desborde horizontal.
 *   3. Controles de 44 x 44 px o más.
 * Además anota si la página no termina de dibujarse (sin <h1>, o con una región que sigue cargando), si terminó en
 * otra URL que la pedida (por ejemplo, una redirección a Ingresar) y si tiró un error de JavaScript.
 *
 * Qué rutas: la lista RUTAS de más abajo. Incluye la 404, /sesion-vencida, «Sin permiso» (cada rol en una ruta de
 * otro rol), el error de red (se fuerza con cy.intercept; no toca el backend) y las pantallas con :id con ids reales
 * que salen de la API al empezar (before). Quedan afuera /catalogo (lo cubre catalogo-ui.cy.js) y las redirecciones
 * /mi-actividad y /mis-proyectos/:id (terminan en rutas que sí están en la lista).
 * Las rutas marcadas `provisoria` son PlaceholderPage: se miden igual, pero no se opina de su contenido.
 *
 * Anchos: 320, 375, 768, 1280 y 1920 px. Temas: claro y oscuro (misma emulación que el catálogo, solo Chromium).
 * Hay un it() por ruta y tema. Cada uno junta todos los problemas, imprime su informe en la terminal y falla si hay
 * alguno; al final, el resumen ruta × regla con todo lo que falló. Con problemas se guarda una captura de página
 * completa en cypress/screenshots/<tema>/<ruta>-<ancho>.
 *
 * La base de datos es compartida: este spec NO escribe. Cada it() instala un guardia que corta cualquier POST, PUT,
 * PATCH o DELETE del navegador a /api (salvo login y logout) y lo anota como problema; la pantalla se abre pero no se
 * confirma nada. La sesión se inicia con cy.request (POST /api/auth/login).
 * Las rutas sin cuenta se miden sin sesión: se borran las cookies y se exige que GET /api/auth/yo dé 401.
 * El RESUMEN anota la fuente raíz medida (16px con el texto normal, 32px con texto-200.config.js) y el navegador.
 *
 * NO va al CI: necesita el backend con la seed de demo y el job ui del CI no lo tiene (por eso no está en .github/).
 *
 * Correrlo en local:
 *   1. Backend con la seed de demo en http://localhost:3000 y, en otra terminal, el front con `npm run dev`
 *      (http://localhost:5173; Vite reenvía /api al backend).
 *   2. npx cypress run --spec cypress/e2e/rutas-ui.cy.js
 *      (con Electron, el navegador por defecto; Chrome y Edge también sirven, Firefox no).
 * Otra URL del front: CYPRESS_BASE_URL=http://localhost:5199 npx cypress run --spec cypress/e2e/rutas-ui.cy.js
 * Las cuentas y su contraseña son las de la seed de demo; si cambian, tocar CUENTAS y CLAVE_DEMO.
 */
import {
  asentar,
  esperarPagina,
  formatearAxe,
  medirControles,
  medirDesborde,
  ocultarBarrasDeScroll,
} from '../support/chequeosUi.js';
import { ANCHOS, emularPreferencias, IMPACTOS_QUE_FALLAN, TEMAS } from '../support/emulacion.js';

/** Cuentas de la seed de demo (credenciales de prueba, solo para localhost). */
const CUENTAS = {
  colaboradora: 'lucia.gomez@mail.com',
  conMensajes: 'devanonima@mail.com',
  colectivo: 'laura@comedoralegre.org',
  admin: 'admin@codigoavoluntad.org',
};
const CLAVE_DEMO = 'demo1234';

const ID_INEXISTENTE = '00000000-0000-4000-8000-000000000000';

/** Ids reales de la seed: se completan en before(), antes del primer it(). */
const datos = {};

/**
 * Rutas a medir. `path` recibe `datos` y devuelve la URL a visitar (se evalúa dentro del it, ya con los ids).
 * `cuenta`: clave de CUENTAS, o nada para visitar sin sesión. `preparar`: cy.* extra antes de visitar.
 */
const RUTAS = [
  // ---------- Sin sesión ----------
  { id: 'inicio', ruta: '/', path: () => '/' },
  // Sin `vista`, Explorar abre en la lista en el celular y en el mapa desde 48em (decisión 74): el mapa se mide
  // con `?vista=mapa` para verlo en todos los anchos; la lista, en «explorar-lista».
  { id: 'explorar', ruta: '/proyectos', variante: 'mapa', path: () => '/proyectos?vista=mapa' },
  {
    id: 'explorar-lista',
    ruta: '/proyectos',
    variante: 'lista',
    path: () => '/proyectos?vista=lista',
  },
  {
    id: 'explorar-error-de-red',
    ruta: '/proyectos',
    variante: 'error de red',
    path: () => '/proyectos?vista=lista',
    preparar: () => cy.intercept('GET', /\/api\/proyectos(\?.*)?$/, { forceNetworkError: true }),
  },
  {
    id: 'proyecto-activo',
    ruta: '/proyectos/:id',
    variante: 'activo, sin sesión',
    path: (d) => `/proyectos/${d.activo.id}`,
  },
  {
    id: 'proyecto-finalizado',
    ruta: '/proyectos/:id',
    variante: 'finalizado, sin sesión',
    path: (d) => `/proyectos/${d.finalizado.id}`,
  },
  {
    id: 'proyecto-no-existe',
    ruta: '/proyectos/:id',
    variante: 'no existe',
    path: () => `/proyectos/${ID_INEXISTENTE}`,
  },
  { id: 'ingresar', ruta: '/ingresar', path: () => '/ingresar' },
  {
    id: 'registro',
    ruta: '/registro',
    path: () => '/registro',
  },
  {
    id: 'registro-colaboradora',
    ruta: '/registro/:rol',
    variante: 'colaboradora',
    path: () => '/registro/colaboradora',
  },
  {
    id: 'registro-colectivo',
    ruta: '/registro/:rol',
    variante: 'colectivo',
    path: () => '/registro/colectivo',
  },
  { id: 'sesion-vencida', ruta: '/sesion-vencida', path: () => '/sesion-vencida' },
  {
    id: '404',
    ruta: '* (404)',
    variante: 'sin sesión',
    path: () => '/esta-pagina-no-existe',
  },

  // ---------- Persona colaboradora ----------
  {
    id: 'inicio-colaboradora',
    ruta: '/',
    variante: 'con sesión de colaboradora',
    path: () => '/',
    cuenta: 'colaboradora',
  },
  {
    id: 'proyecto-colaboradora',
    ruta: '/proyectos/:id',
    variante: 'activo, colaboradora',
    path: (d) => `/proyectos/${d.activo.id}`,
    cuenta: 'colaboradora',
  },
  {
    id: '404-colaboradora',
    ruta: '* (404)',
    variante: 'con sesión de colaboradora',
    path: () => '/esta-pagina-no-existe',
    cuenta: 'colaboradora',
  },
  {
    id: 'mis-postulaciones',
    ruta: '/mi-actividad/postulaciones',
    path: () => '/mi-actividad/postulaciones',
    cuenta: 'colaboradora',
  },
  {
    id: 'mis-colaboraciones',
    ruta: '/mi-actividad/colaboraciones',
    path: () => '/mi-actividad/colaboraciones',
    cuenta: 'colaboradora',
  },
  {
    id: 'mensajes',
    ruta: '/mensajes',
    variante: 'con mensajes',
    path: () => '/mensajes',
    cuenta: 'conMensajes',
  },
  {
    id: 'mensajes-vacia',
    ruta: '/mensajes',
    variante: 'sin mensajes',
    path: () => '/mensajes',
    cuenta: 'colaboradora',
  },
  {
    id: 'perfil',
    ruta: '/perfil',
    path: () => '/perfil',
    cuenta: 'colaboradora',
  },
  {
    id: 'postular',
    ruta: '/proyectos/:id/postular/:perfilId',
    variante: 'formulario',
    path: (d) => `/proyectos/${d.postularLibre.proyectoId}/postular/${d.postularLibre.perfilId}`,
    cuenta: 'conMensajes',
  },
  {
    id: 'postular-ya-postulada',
    ruta: '/proyectos/:id/postular/:perfilId',
    variante: 'ya postulada',
    path: (d) => `/proyectos/${d.postularYa.proyectoId}/postular/${d.postularYa.perfilId}`,
    cuenta: 'colaboradora',
  },
  {
    id: 'postular-cerrado',
    ruta: '/proyectos/:id/postular/:perfilId',
    variante: 'proyecto finalizado',
    path: (d) => `/proyectos/${d.finalizado.id}/postular/${d.finalizado.perfiles[0].id}`,
    cuenta: 'conMensajes',
  },
  {
    id: 'sin-permiso-colaboradora',
    ruta: '/mis-proyectos',
    variante: 'sin permiso (colaboradora)',
    path: () => '/mis-proyectos',
    cuenta: 'colaboradora',
  },

  // ---------- Colectivo ----------
  {
    id: 'inicio-colectivo',
    ruta: '/',
    variante: 'con sesión de colectivo',
    path: () => '/',
    cuenta: 'colectivo',
  },
  {
    id: 'proyecto-colectivo',
    ruta: '/proyectos/:id',
    variante: 'propio, colectivo',
    path: (d) => `/proyectos/${d.propioActivo.id}`,
    cuenta: 'colectivo',
  },
  {
    id: 'mis-proyectos',
    ruta: '/mis-proyectos',
    path: () => '/mis-proyectos',
    cuenta: 'colectivo',
  },
  {
    id: 'proyecto-nuevo',
    ruta: '/mis-proyectos/nuevo',
    path: () => '/mis-proyectos/nuevo',
    cuenta: 'colectivo',
  },
  {
    id: 'postulaciones-recibidas',
    ruta: '/mis-proyectos/:id/postulaciones',
    path: (d) => `/mis-proyectos/${d.propioActivo.id}/postulaciones`,
    cuenta: 'colectivo',
  },
  {
    id: 'perfiles',
    ruta: '/mis-proyectos/:id/perfiles',
    variante: 'activo',
    path: (d) => `/mis-proyectos/${d.propioActivo.id}/perfiles`,
    cuenta: 'colectivo',
  },
  {
    id: 'equipo',
    ruta: '/mis-proyectos/:id/equipo',
    path: (d) => `/mis-proyectos/${d.propioActivo.id}/equipo`,
    cuenta: 'colectivo',
  },
  {
    id: 'avance',
    ruta: '/mis-proyectos/:id/avance',
    variante: 'activo',
    path: (d) => `/mis-proyectos/${d.propioActivo.id}/avance`,
    cuenta: 'colectivo',
  },
  {
    id: 'editar',
    ruta: '/mis-proyectos/:id/editar',
    variante: 'activo',
    path: (d) => `/mis-proyectos/${d.propioActivo.id}/editar`,
    cuenta: 'colectivo',
  },
  {
    id: 'perfiles-finalizado',
    ruta: '/mis-proyectos/:id/perfiles',
    variante: 'finalizado',
    path: (d) => `/mis-proyectos/${d.propioFinalizado.id}/perfiles`,
    cuenta: 'colectivo',
  },
  {
    id: 'avance-finalizado',
    ruta: '/mis-proyectos/:id/avance',
    variante: 'finalizado',
    path: (d) => `/mis-proyectos/${d.propioFinalizado.id}/avance`,
    cuenta: 'colectivo',
  },
  {
    id: 'editar-finalizado',
    ruta: '/mis-proyectos/:id/editar',
    variante: 'finalizado',
    path: (d) => `/mis-proyectos/${d.propioFinalizado.id}/editar`,
    cuenta: 'colectivo',
  },
  {
    id: 'colaboradoras',
    ruta: '/colaboradoras',
    path: () => '/colaboradoras',
    cuenta: 'colectivo',
  },
  {
    id: 'colaboradora',
    ruta: '/colaboradoras/:id',
    path: (d) => `/colaboradoras/${d.colaboradoraId}`,
    cuenta: 'colectivo',
    // El <h1> lleva el nombre de una persona de la seed: el informe no lo imprime.
    tituloConNombre: true,
  },
  {
    id: 'colaboradora-mensaje',
    ruta: '/colaboradoras/:id/mensaje',
    path: (d) => `/colaboradoras/${d.colaboradoraId}/mensaje`,
    cuenta: 'colectivo',
    // El <h1> lleva el nombre de una persona de la seed: el informe no lo imprime.
    tituloConNombre: true,
  },
  {
    id: 'organizacion',
    ruta: '/organizacion',
    path: () => '/organizacion',
    cuenta: 'colectivo',
  },
  {
    id: 'sin-permiso-colectivo',
    ruta: '/mensajes',
    variante: 'sin permiso (colectivo)',
    path: () => '/mensajes',
    cuenta: 'colectivo',
  },

  // ---------- Administración ----------
  {
    id: 'admin',
    ruta: '/admin',
    path: () => '/admin',
    cuenta: 'admin',
    provisoria: true,
  },
  {
    id: 'sin-permiso-admin',
    ruta: '/mis-proyectos',
    variante: 'sin permiso (administración)',
    path: () => '/mis-proyectos',
    cuenta: 'admin',
  },
];

const nombreDe = (r) => `${r.ruta}${r.variante ? ` (${r.variante})` : ''}`;
/** Marca de las pantallas que todavía son un PlaceholderPage; va en los informes en lugar de cualquier dato de autoría. */
const marcaDe = (r) => (r.provisoria ? ' [pantalla en construcción]' : '');

// Los errores de JavaScript de la página no cortan el chequeo: se anotan como problema de la ruta que los tiró.
let erroresDePagina = [];
Cypress.on('uncaught:exception', (error) => {
  if (!/ResizeObserver loop/.test(error.message)) erroresDePagina.push(error.message);
  return false;
});

// Escrituras que el navegador intentó mandar a la API (las corta el guardia de cada it).
let escriturasCortadas = [];

// Todo lo medido, para el resumen del final.
const resultados = [];
let combinacionesMedidas = 0;
const combinacionesConProblemas = new Set();

// Fuente raíz medida en cada página (getComputedStyle(document.documentElement).fontSize): 16px con el texto normal y
// 32px con cypress/texto-200.config.js. Así cada log dice con qué tamaño de texto corrió.
const fuentesRaiz = new Set();
let fuenteRaizDeEstaRuta = '';
const navegador = () =>
  `${Cypress.browser.displayName} ${Cypress.browser.version}${Cypress.browser.isHeadless ? ' (sin ventana)' : ''}`;

/** Agrupa los problemas de una ruta y junta los anchos de los que se repiten, para un informe corto. */
function armarInforme(ruta, tema, problemas) {
  const grupos = new Map();
  for (const problema of problemas) {
    const clave = `${problema.regla}|${problema.detalle}`;
    const previo = grupos.get(clave) ?? { ...problema, anchos: [] };
    if (problema.ancho !== null) previo.anchos.push(problema.ancho);
    grupos.set(clave, previo);
  }
  const lineas = [...grupos.values()].map((problema) => {
    const donde = problema.anchos.length ? `${problema.anchos.join(', ')} px` : 'al cargar';
    // Con sesión, el texto de los elementos, los valores de atributos de los selectores (axe arma algunos con el
    // href, como un enlace a WhatsApp) y los errores de JavaScript pueden traer usuarios, nombres o teléfonos de la
    // seed: no se imprimen. Queda la regla, el elemento sin sus valores y el ancho.
    const detalle = !ruta.cuenta
      ? problema.detalle
      : problema.regla === 'error de JavaScript'
        ? '[mensaje con sesión]'
        : problema.detalle
            .replace(/«.*»/g, '«[texto con sesión]»')
            .replace(/\[[^\]]*=[^\]]*\]/g, '[…]');
    return `  - [${tema} · ${donde}] ${problema.regla}: ${detalle}`;
  });
  return `${nombreDe(ruta)}${marcaDe(ruta)} en tema ${tema} (fuente raíz ${fuenteRaizDeEstaRuta || 'sin medir'}): ${problemas.length} problema${problemas.length === 1 ? '' : 's'}\n${lineas.join('\n')}`;
}

/** Resumen ruta × regla de toda la corrida. */
function armarResumen() {
  const columnas = ['desborde', 'control chico', 'axe', 'otros'];
  const claseDe = (regla) =>
    regla === 'desborde' || regla === 'control chico'
      ? regla
      : regla.startsWith('axe')
        ? 'axe'
        : 'otros';
  const porRuta = new Map();
  for (const r of resultados) {
    const fila = porRuta.get(r.ruta.id) ?? { ruta: r.ruta, celdas: new Map() };
    const clase = claseDe(r.regla);
    const celda = fila.celdas.get(clase) ?? { detalles: new Set(), combinaciones: new Set() };
    celda.detalles.add(
      clase === 'axe' ? r.detalle.split(':')[0] : r.regla === 'desborde' ? '' : r.regla
    );
    celda.combinaciones.add(`${r.tema} ${r.ancho ?? 'carga'}`);
    fila.celdas.set(clase, celda);
    porRuta.set(r.ruta.id, fila);
  }
  const lineas = [];
  for (const { ruta, celdas } of porRuta.values()) {
    const partes = columnas
      .filter((c) => celdas.has(c))
      .map((c) => {
        const { detalles, combinaciones } = celdas.get(c);
        const que = [...detalles].filter(Boolean).join(', ');
        return `${c}${que ? ` (${que})` : ''} en ${combinaciones.size} comb.`;
      });
    lineas.push(`${nombreDe(ruta)}${marcaDe(ruta)}: ${partes.join(' | ')}`);
  }
  const limpias = RUTAS.filter((r) => !porRuta.has(r.id)).map((r) => `${nombreDe(r)}${marcaDe(r)}`);
  if (combinacionesMedidas === 0)
    return 'RESUMEN rutas-ui: no se llegó a medir nada (mirar el primer error).';
  return [
    `RESUMEN rutas-ui: ${RUTAS.length} rutas x ${ANCHOS.length} anchos x ${TEMAS.length} temas = ` +
      `${RUTAS.length * ANCHOS.length * TEMAS.length} combinaciones; medidas ${combinacionesMedidas}, ` +
      `con problemas ${combinacionesConProblemas.size}.`,
    `Fuente raíz medida en la página: ${[...fuentesRaiz].sort().join(' y ') || 'sin medir'} ` +
      `(16px = texto normal, 32px = texto al 200 %). Navegador: ${navegador()}.`,
    `Rutas con problemas (${porRuta.size}):`,
    ...lineas.map((l) => `  ${l}`),
    `Rutas sin problemas (${limpias.length}):`,
    ...limpias.map((l) => `  ${l}`),
  ].join('\n');
}

function iniciarSesion(clave) {
  cy.session(
    clave,
    () => {
      cy.request('POST', '/api/auth/login', {
        email: CUENTAS[clave],
        password: CLAVE_DEMO,
      })
        .its('status')
        .should('eq', 200);
    },
    {
      validate: () => {
        cy.request({ url: '/api/auth/yo', failOnStatusCode: false })
          .its('status')
          .should('eq', 200);
      },
    }
  );
}

/**
 * Garantiza que la ruta se mide sin sesión. before() inicia sesión con cy.request y esa cookie sobrevive hasta el primer
 * it() (testIsolation solo limpia antes de cada test, no antes del before), así que se borra a mano y se comprueba que
 * el backend ya no reconoce a nadie: si GET /api/auth/yo no da 401, el test falla.
 */
function visitarSinSesion() {
  cy.clearAllCookies();
  cy.request({ url: '/api/auth/yo', failOnStatusCode: false })
    .its('status')
    .then((estado) => {
      expect(estado, 'GET /api/auth/yo antes de medir una ruta sin cuenta (debe dar 401)').to.eq(
        401
      );
    });
}

/** Corta toda escritura del navegador a /api (la base es compartida), salvo login y logout. */
function instalarGuardiaDeEscritura() {
  cy.intercept({ url: '**/api/**', method: /^(POST|PUT|PATCH|DELETE)$/ }, (req) => {
    if (/\/api\/auth\/(login|logout)(\?|$)/.test(req.url)) return;
    escriturasCortadas.push(`${req.method} ${new URL(req.url).pathname}`);
    req.reply({
      statusCode: 503,
      body: { codigo: 'BLOQUEADO_POR_EL_CHEQUEO', message: 'rutas-ui no escribe en la base' },
    });
  });
}

/** Entra con una cuenta y devuelve el cuerpo de GET /api/auth/yo. */
function entrar(clave) {
  return cy
    .request('POST', '/api/auth/login', { email: CUENTAS[clave], password: CLAVE_DEMO })
    .then(() => cy.request('/api/auth/yo'))
    .then(({ body }) => body);
}

describe('Todas las rutas: reglas de UI', () => {
  // axe-core se lee del disco una sola vez (ver el spec del catálogo).
  let fuenteAxe = '';

  before(() => {
    cy.readFile('node_modules/axe-core/axe.min.js', { log: false, timeout: 60000 }).then(
      (fuente) => {
        fuenteAxe = fuente;
      }
    );

    cy.request('/api/proyectos?limite=50').then(({ body }) => {
      const proyectos = body.resultados;
      datos.proyectos = proyectos;
      datos.activo = proyectos.find((p) => p.estado === 'ACTIVO' && p.aceptaPostulaciones);
      datos.finalizado = proyectos.find((p) => p.estado === 'FINALIZADO');
      expect(datos.activo, 'un proyecto ACTIVO que acepta postulaciones en la seed').to.exist;
      expect(datos.finalizado, 'un proyecto FINALIZADO en la seed').to.exist;
      expect(
        datos.finalizado.perfiles,
        'perfiles del proyecto FINALIZADO'
      ).to.have.length.greaterThan(0);
    });

    entrar('colectivo').then((yo) => {
      const propios = datos.proyectos.filter((p) => p.colectivoId === yo.colectivoId);
      datos.propioActivo = propios.find((p) => p.estado === 'ACTIVO');
      datos.propioFinalizado = propios.find((p) => p.estado === 'FINALIZADO');
      expect(datos.propioActivo, 'un proyecto ACTIVO del colectivo de la seed').to.exist;
      expect(datos.propioFinalizado, 'un proyecto FINALIZADO del colectivo de la seed').to.exist;
    });

    const postulaciones = (yo) =>
      cy
        .request(`/api/colaboradoras/${yo.colaboradoraId}/postulaciones?limite=50`)
        .then(({ body }) =>
          body.resultados.map((p) => ({
            estado: p.estado,
            proyectoId: p.proyecto?.id ?? p.proyectoId,
            perfilId: p.perfilId ?? p.perfil?.id,
          }))
        );

    entrar('conMensajes')
      .then(postulaciones)
      .then((hechas) => {
        const yaUsados = new Set(hechas.map((h) => h.perfilId));
        for (const proyecto of datos.proyectos) {
          if (proyecto.estado !== 'ACTIVO' || !proyecto.aceptaPostulaciones) continue;
          const perfil = proyecto.perfiles.find((p) => !yaUsados.has(p.id));
          if (perfil && !datos.postularLibre) {
            datos.postularLibre = { proyectoId: proyecto.id, perfilId: perfil.id };
          }
        }
        expect(datos.postularLibre, 'un perfil abierto al que la cuenta con mensajes no se postuló')
          .to.exist;
      });

    entrar('colaboradora')
      .then(postulaciones)
      .then((hechas) => {
        datos.postularYa = hechas.find((h) => h.estado === 'PENDIENTE');
        expect(datos.postularYa, 'una postulación PENDIENTE de la colaboradora de la seed').to
          .exist;
      });

    cy.request('/api/colaboradoras?limite=50').then(({ body }) => {
      datos.colaboradoraId = body.resultados[0]?.id;
      expect(datos.colaboradoraId, 'una persona colaboradora en la seed').to.exist;
    });

    // Las sesiones de arriba no tienen que llegar al primer it().
    cy.clearAllCookies();
  });

  after(() => {
    emularPreferencias('', '');
    cy.then(() => cy.task('informe', armarResumen(), { log: false }));
  });

  RUTAS.forEach((ruta) => {
    TEMAS.forEach((tema) => {
      it(`${nombreDe(ruta)} · ${tema.nombre}`, () => {
        const problemas = [];
        let titulo = '';
        const anotar = (ancho, encontrados) => {
          encontrados.forEach((p) => problemas.push({ ancho, ...p }));
          return encontrados.length;
        };
        const path = ruta.path(datos);

        if (ruta.cuenta) iniciarSesion(ruta.cuenta);
        else visitarSinSesion();
        instalarGuardiaDeEscritura();
        ruta.preparar?.();
        emularPreferencias(tema.valor, 'reduce');

        erroresDePagina = [];
        escriturasCortadas = [];
        fuenteRaizDeEstaRuta = '';
        cy.visit(path);
        cy.window({ log: false }).then((win) =>
          esperarPagina(win).then((estado) => {
            fuenteRaizDeEstaRuta = win.getComputedStyle(win.document.documentElement).fontSize;
            fuentesRaiz.add(fuenteRaizDeEstaRuta);
            titulo = win.document.querySelector('main h1')?.textContent.trim() ?? '';
            if (estado === 'sin-main') {
              anotar(null, [
                {
                  regla: 'no se muestra',
                  detalle: 'después de 15 s la página no dibujó su <main>; mirar la consola',
                },
              ]);
            } else if (estado === 'sin-h1') {
              anotar(null, [
                { regla: 'sin h1', detalle: 'después de 15 s la página no dibujó su <h1>' },
              ]);
            } else if (estado === 'cargando') {
              anotar(null, [
                {
                  regla: 'sigue cargando',
                  detalle: 'después de 15 s una región seguía con aria-busy="true"',
                },
              ]);
            }
            const esperado = new URL(path, 'http://x').pathname;
            if (win.location.pathname !== esperado) {
              anotar(null, [
                {
                  regla: 'otra URL',
                  detalle: `se pidió ${esperado} y terminó en ${win.location.pathname}${win.location.search}`,
                },
              ]);
            }
            const oscuro = win.matchMedia('(prefers-color-scheme: dark)').matches;
            if (oscuro !== (tema.valor === 'dark')) {
              throw new Error(
                `El navegador no aplicó la emulación del tema ${tema.nombre}; ` +
                  'este chequeo necesita Electron, Chrome o Edge.'
              );
            }
            ocultarBarrasDeScroll(win);
          })
        );
        cy.window({ log: false }).then((win) => win.eval(fuenteAxe));

        ANCHOS.forEach(({ ancho, alto }) => {
          cy.viewport(ancho, alto);
          cy.window({ log: false }).then((win) =>
            esperarPagina(win, 5000, 250).then(() => asentar(win))
          );
          let nuevos = 0;
          cy.window({ log: false }).then((win) => {
            nuevos += anotar(ancho, [...medirDesborde(win), ...medirControles(win)]);
          });
          cy.checkA11y(
            null,
            { includedImpacts: IMPACTOS_QUE_FALLAN },
            (violaciones) => {
              nuevos += anotar(ancho, violaciones.map(formatearAxe));
            },
            true
          );
          cy.then(() => {
            combinacionesMedidas += 1;
            if (nuevos > 0) {
              combinacionesConProblemas.add(`${ruta.id}|${tema.nombre}|${ancho}`);
              cy.screenshot(`${tema.nombre}/${ruta.id}-${ancho}`, {
                capture: 'fullPage',
                log: false,
              });
            }
          });
        });

        cy.then(() => {
          anotar(
            null,
            erroresDePagina.map((mensaje) => ({
              regla: 'error de JavaScript',
              detalle: mensaje,
            }))
          );
          anotar(
            null,
            [...new Set(escriturasCortadas)].map((escritura) => ({
              regla: 'escritura en la API',
              detalle: `la página mandó ${escritura} sin que nadie confirmara nada (el chequeo la cortó)`,
            }))
          );
          for (const problema of problemas) {
            resultados.push({ ruta, tema: tema.nombre, ...problema });
            if (problema.ancho === null) {
              combinacionesConProblemas.add(`${ruta.id}|${tema.nombre}|carga`);
            }
          }
        });

        cy.then(() => {
          if (problemas.length === 0) {
            cy.task(
              'informe',
              `OK ${nombreDe(ruta)} · tema ${tema.nombre} · h1 «${ruta.tituloConNombre ? '[nombre de una persona]' : titulo}»: ${ANCHOS.length} anchos ` +
                `(${ANCHOS.map(({ ancho: a }) => a).join(', ')} px) sin problemas. ` +
                `Fuente raíz ${fuenteRaizDeEstaRuta}.`,
              { log: false }
            );
            return;
          }
          const informe = armarInforme(ruta, tema.nombre, problemas);
          cy.task('informe', informe, { log: false }).then(() => {
            throw new Error(informe);
          });
        });
      });
    });
  });
});
