/* global cy, describe, it, before, after, expect */

/**
 * Prueba de punta a punta del flujo «postularse → aceptar», contra la app real (front + API local con la seed de
 * demo). No usa mocks ni cy.intercept: cada paso pasa por la API.
 *
 * El flujo:
 *   1. Una persona colaboradora ingresa, abre un proyecto con un perfil con búsqueda abierta, se postula desde la
 *      pantalla «Confirmación de postulación» y ve su postulación pendiente en Mis postulaciones.
 *   2. El colectivo dueño ingresa, va a Postulaciones recibidas, acepta esa postulación y la persona aparece en
 *      Equipo y contactos.
 *   3. La colaboradora vuelve a ingresar y ve su postulación aceptada.
 *
 * Repetible: en before() se crea por la API (POST /api/auth/registro) una colaboradora nueva con email y nickname
 * únicos por corrida, así nunca choca con una postulación de una corrida anterior. El proyecto y el perfil se eligen
 * en before() entre los del colectivo de la seed (un proyecto ACTIVO que acepta postulaciones y un perfil con búsqueda
 * abierta y lugar libre), así no depende de un id fijo. En after() el colectivo desasocia a la persona (PATCH con
 * FINALIZADA): el equipo del proyecto no crece de corrida en corrida. La cuenta creada queda en la base (la API no
 * tiene baja de cuentas).
 *
 * Se selecciona por rol y nombre accesible (enlaces, botones, encabezados, etiquetas de campo), no por clases.
 *
 * NO va al CI: necesita el backend con la seed de demo.
 * Correrlo en local (backend en http://localhost:3000 y el front con Vite reenviando /api):
 *   CYPRESS_BASE_URL=http://localhost:5199 npx cypress run --spec cypress/e2e/postular-aceptar.cy.js
 * La cuenta del colectivo y la contraseña son las de la seed de demo (las mismas que usa rutas-ui.cy.js).
 */

/** Colectivo dueño en la seed de demo (credenciales de prueba, solo para localhost). */
const COLECTIVO = { email: 'laura@comedoralegre.org', password: 'demo1234' };

const marca = `${Date.now()}`;
const COLABORADORA = {
  email: `e2e.postular.${marca}@prueba.test`,
  password: `clave-e2e-${marca}`,
  nickname: `PruebaE2E${marca}`,
};

/** Lo que before() elige de la API: el proyecto y el perfil a los que se postula. */
const elegido = { proyecto: null, perfil: null };

const iniciarSesionPorApi = ({ email, password }) =>
  cy.request('POST', '/api/auth/login', { email, password }).its('body');

/** El <input> asociado a la etiqueta visible (como getByLabelText). */
const campo = (etiqueta) =>
  cy
    .contains('label', etiqueta)
    .invoke('attr', 'for')
    .then((id) => cy.get(`[id="${id}"]`));

/** Ingresa por la pantalla de Ingresar, como lo haría la persona. */
function ingresar({ email, password }) {
  cy.clearCookies();
  cy.visit('/ingresar');
  cy.contains('h1', 'Ingresar').should('be.visible');
  campo(/^Email/).type(email);
  campo(/^Contraseña/).type(password, { log: false });
  cy.contains('form button', 'Ingresar').click();
  cy.location('pathname').should('not.eq', '/ingresar');
}

/** ¿El perfil tiene lugar libre? Sin cupo (null) no tiene límite. */
function tieneLugar(proyecto, perfil) {
  if (perfil.cupo == null) return true;
  const ocupados = (proyecto.colaboraciones ?? []).filter(
    (c) => c.perfilId === perfil.id && c.estado === 'ACEPTADA'
  ).length;
  return ocupados < perfil.cupo;
}

describe('Flujo postularse → aceptar (E2E contra la API local)', () => {
  before(() => {
    // 1. Proyecto y perfil del colectivo de la seed.
    cy.clearCookies();
    iniciarSesionPorApi(COLECTIVO).then(({ colectivoId }) => {
      expect(colectivoId, 'la cuenta de la seed es de un colectivo').to.be.a('string');
      cy.request(`/api/colectivos/${colectivoId}/proyectos?limite=50`)
        .its('body.resultados')
        .then((proyectos) => {
          const candidatos = proyectos.filter(
            (p) => p.estado === 'ACTIVO' && p.aceptaPostulaciones
          );
          expect(candidatos, 'proyectos ACTIVOS que aceptan postulaciones').to.not.be.empty;
          // Recorre los candidatos hasta dar con un perfil abierto con lugar.
          const buscar = (i) => {
            if (i >= candidatos.length)
              throw new Error('Ningún perfil con búsqueda abierta y lugar libre');
            return cy
              .request(`/api/proyectos/${candidatos[i].id}`)
              .its('body')
              .then((proyecto) => {
                const perfil = proyecto.perfiles.find(
                  (pf) => pf.busquedaAbierta && pf.aceptaPostulaciones && tieneLugar(proyecto, pf)
                );
                if (!perfil) return buscar(i + 1);
                elegido.proyecto = proyecto;
                elegido.perfil = perfil;
                return undefined;
              });
          };
          return buscar(0);
        });
    });
    cy.request('POST', '/api/auth/logout');

    // 2. Una colaboradora nueva, única en esta corrida.
    // La API solo deja postularse si la persona tiene alguna de las habilidades que pide el perfil: se registra con
    // las requeridas del perfil elegido.
    cy.clearCookies();
    cy.then(() =>
      cy.request('POST', '/api/auth/registro', {
        tipo: 'COLABORADORA',
        email: COLABORADORA.email,
        password: COLABORADORA.password,
        colaboradora: {
          nickname: COLABORADORA.nickname,
          habilidadIds: (elegido.perfil.habilidadesRequeridas ?? []).map((h) => h.id),
        },
      })
    )
      .its('status')
      .should('eq', 201);
    cy.request('POST', '/api/auth/logout');
    cy.clearCookies();
  });

  after(() => {
    // Desasocia a la colaboradora de esta corrida si quedó en el equipo (no falla si no llegó a aceptarse).
    if (!elegido.proyecto) return;
    cy.clearCookies();
    iniciarSesionPorApi(COLECTIVO);
    cy.request(`/api/proyectos/${elegido.proyecto.id}/postulaciones?limite=50`)
      .its('body.resultados')
      .then((postulaciones) => {
        const mia = postulaciones.find(
          (p) => p.colaboradora?.nombreVisible === COLABORADORA.nickname && p.estado === 'ACEPTADA'
        );
        if (mia) {
          cy.request('PATCH', `/api/proyectos/${elegido.proyecto.id}/postulaciones/${mia.id}`, {
            estado: 'FINALIZADA',
          });
        }
      });
    cy.request('POST', '/api/auth/logout');
  });

  it('la colaboradora se postula a un perfil con búsqueda abierta y ve su postulación pendiente', () => {
    const { proyecto, perfil } = elegido;
    ingresar(COLABORADORA);

    cy.visit(`/proyectos/${proyecto.id}`);
    cy.contains('h1', proyecto.titulo).should('be.visible');
    cy.contains('a', `Postularme a ${perfil.descripcion}`).click();

    cy.location('pathname').should('eq', `/proyectos/${proyecto.id}/postular/${perfil.id}`);
    cy.contains('h1', 'Confirmación de postulación').should('be.visible');
    cy.get(`form[aria-label="Postularme a ${perfil.descripcion}"]`).within(() => {
      cy.contains('button', `Postularme a ${perfil.descripcion}`).click();
    });

    cy.contains('h2', 'Postulación enviada')
      .closest('section')
      .within(() => {
        cy.contains('Pendiente').should('be.visible');
        cy.contains('a', 'Ver mis postulaciones').click();
      });

    cy.location('pathname').should('eq', '/mi-actividad/postulaciones');
    cy.contains('article h3', proyecto.titulo)
      .closest('article')
      .within(() => {
        cy.contains(`Perfil: ${perfil.descripcion}`).should('be.visible');
        cy.contains('Pendiente').should('be.visible');
        cy.contains('button', 'Retirar postulación').should('be.visible');
      });
  });

  it('el colectivo dueño acepta la postulación y la persona aparece en el equipo', () => {
    const { proyecto, perfil } = elegido;
    ingresar(COLECTIVO);

    cy.get('nav[aria-label="Principal"]').contains('a', 'Mis proyectos').click();
    cy.location('pathname').should('eq', '/mis-proyectos');
    cy.contains('a', proyecto.titulo).click();

    cy.location('pathname').should('eq', `/mis-proyectos/${proyecto.id}/postulaciones`);
    cy.contains('h1', 'Postulaciones recibidas').should('be.visible');
    cy.get(
      `button[aria-label="Aceptar la postulación de ${COLABORADORA.nickname} a ${perfil.descripcion}"]`
    )
      .should('be.visible')
      .click();

    // Aceptar es directo y avisa con un toast (decisión 12); la tarjeta pasa a «Recién resueltas» como aceptada.
    cy.contains('[role="status"], [role="alert"]', COLABORADORA.nickname).should('exist');
    cy.contains('article', COLABORADORA.nickname).within(() => {
      cy.contains('Aceptada').should('be.visible');
    });

    cy.contains('a', 'Equipo y contactos').click();
    cy.location('pathname').should('eq', `/mis-proyectos/${proyecto.id}/equipo`);
    cy.contains('h1', 'Equipo y contactos').should('be.visible');
    cy.contains('h2', perfil.descripcion)
      .closest('section')
      .within(() => {
        cy.contains('article h3', COLABORADORA.nickname).should('be.visible');
        cy.contains('button', `Desasociar a ${COLABORADORA.nickname}`).should('be.visible');
      });
  });

  it('la colaboradora ve su postulación aceptada', () => {
    const { proyecto, perfil } = elegido;
    ingresar(COLABORADORA);

    cy.visit('/mi-actividad/postulaciones');
    cy.contains('article h3', proyecto.titulo)
      .closest('article')
      .within(() => {
        cy.contains(`Perfil: ${perfil.descripcion}`).should('be.visible');
        cy.contains('Aceptada').should('be.visible');
        cy.contains('button', 'Retirar postulación').should('not.exist');
      });
  });
});
