/* global cy, describe, it, before, expect */

/**
 * Flujo de punta a punta: una persona se postula y el colectivo la acepta (enunciado de la Entrega 3: «Cypress del
 * flujo postularse y aceptar»). Usa la app real, como los chequeos de UI de Nico (rutas-ui.cy.js), con el backend y
 * la seed de demo.
 *
 * Qué hace:
 *   1. Crea una cuenta de colaboradora nueva con cy.request (POST /api/auth/registro), con un alias distinto en cada
 *      corrida y las habilidades que pide el perfil (sin ellas el backend no la deja postularse). Así el flujo se puede repetir sin reiniciar la seed: una persona no puede volver a postularse al
 *      mismo proyecto.
 *   2. Con esa cuenta, entra a la página del proyecto, toca «Postularme a ‹perfil›» y confirma la postulación.
 *   3. Con la cuenta del colectivo dueño, entra a Postulaciones recibidas y acepta la postulación de esa persona.
 *   4. En Equipo y contactos, la persona aparece con su contacto.
 *   5. Con la cuenta de la persona, el proyecto aparece en Mis colaboraciones.
 *
 * Qué proyecto: el primero de la seed que es del colectivo de CUENTAS.colectivo, está activo, acepta postulaciones y
 * tiene un perfil sin cupo (se busca con la API en before()). En la seed de demo es «Sitio web institucional»,
 * perfil Frontend.
 *
 * A diferencia de rutas-ui.cy.js, este spec SÍ escribe en la base: crea una cuenta, una postulación y la acepta.
 * Por eso conviene correrlo con la seed de demo y no con datos reales. Las sesiones se inician con cy.request, como en
 * rutas-ui.cy.js; todo lo que se prueba (postularse, aceptar, ver el equipo) se hace en la pantalla.
 *
 * NO va al CI: necesita el backend con la seed de demo y el job ui del CI no lo tiene (igual que rutas-ui.cy.js).
 *
 * Correrlo en local:
 *   1. Backend con la seed de demo en http://localhost:3000 y, en otra terminal, el front con `npm run dev`
 *      (http://localhost:5173; Vite reenvía /api al backend).
 *   2. npx cypress run --spec cypress/e2e/postular-y-aceptar.cy.js
 *      (o `npm run e2e` y elegirlo en la ventana de Cypress, para verlo paso a paso).
 * Las cuentas y su contraseña son las de la seed de demo; si cambian, tocar CUENTAS y CLAVE_DEMO.
 */

/** Cuentas de la seed de demo (credenciales de prueba, solo para localhost). */
const CUENTAS = {
  colectivo: 'laura@comedoralegre.org',
};
const CLAVE_DEMO = 'demo1234';

/** La persona que se postula: una cuenta nueva por corrida. */
const marca = Date.now();
const PERSONA = {
  email: `e2e.${marca}@mail.com`,
  alias: `e2e${marca}`,
};

/** El proyecto y el perfil del flujo: se completan en before(). */
const datos = {};

/** Entra con una cuenta de la seed (cy.session guarda la cookie entre pasos, como en rutas-ui.cy.js). */
function iniciarSesion(email) {
  cy.session(
    email,
    () => {
      cy.request('POST', '/api/auth/login', { email, password: CLAVE_DEMO })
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

describe('Postularse y aceptar', () => {
  before(() => {
    // El colectivo dueño y su proyecto
    cy.request('POST', '/api/auth/login', { email: CUENTAS.colectivo, password: CLAVE_DEMO })
      .then(() => cy.request('/api/auth/yo'))
      .then(({ body: colectivo }) =>
        cy.request('/api/proyectos?limite=50').then(({ body }) => {
          const proyecto = body.resultados.find(
            (p) =>
              p.colectivoId === colectivo.colectivoId &&
              p.estado === 'ACTIVO' &&
              p.perfiles.some((perfil) => perfil.aceptaPostulaciones && perfil.cupo === null)
          );
          expect(proyecto, 'un proyecto activo del colectivo con un perfil sin cupo en la seed').to
            .exist;
          datos.proyecto = proyecto;
          datos.perfil = proyecto.perfiles.find((p) => p.aceptaPostulaciones && p.cupo === null);
        })
      );

    // La persona que se postula: una cuenta nueva, con las habilidades que pide el perfil (si no, el backend rechaza
    // la postulación con 422 HABILIDAD_INCOMPATIBLE) y un email de contacto para que el colectivo lo vea al aceptar.
    // Va dentro de cy.then: el cuerpo necesita el perfil, que recién se conoce cuando responde la API de arriba
    cy.clearAllCookies();
    cy.then(() =>
      cy
        .request('POST', '/api/auth/registro', {
          tipo: 'COLABORADORA',
          email: PERSONA.email,
          password: CLAVE_DEMO,
          colaboradora: {
            nickname: PERSONA.alias,
            aceptaMensajesInternos: true,
            mediosDeContacto: [{ tipo: 'EMAIL', valor: PERSONA.email }],
            habilidadIds: datos.perfil.habilidadesRequeridas.map((habilidad) => habilidad.id),
          },
        })
        .its('status')
        .should('eq', 201)
    );
  });

  it('la persona se postula desde la página del proyecto', () => {
    iniciarSesion(PERSONA.email);
    cy.visit(`/proyectos/${datos.proyecto.id}`);

    cy.contains('a', `Postularme a ${datos.perfil.descripcion}`).click();
    cy.location('pathname').should(
      'eq',
      `/proyectos/${datos.proyecto.id}/postular/${datos.perfil.id}`
    );
    cy.contains('button', `Postularme a ${datos.perfil.descripcion}`).click();

    cy.contains('Postulación enviada').should('be.visible');
  });

  it('el colectivo acepta la postulación y la persona aparece en el equipo con su contacto', () => {
    iniciarSesion(CUENTAS.colectivo);
    cy.visit(`/mis-proyectos/${datos.proyecto.id}/postulaciones`);

    cy.get(
      `button[aria-label="Aceptar la postulación de ${PERSONA.alias} a ${datos.perfil.descripcion}"]`
    ).click();
    cy.contains(`Aceptaste a ${PERSONA.alias} en ${datos.perfil.descripcion}.`).should('exist');
    cy.contains(`Contacto de ${PERSONA.alias}`).should('be.visible');

    cy.visit(`/mis-proyectos/${datos.proyecto.id}/equipo`);
    cy.contains('h3', PERSONA.alias).should('be.visible');
    cy.contains(`Contacto de ${PERSONA.alias}`).should('be.visible');
    cy.get(`a[href="mailto:${PERSONA.email}"]`).should('be.visible');
  });

  it('la persona ve el proyecto en Mis colaboraciones', () => {
    iniciarSesion(PERSONA.email);
    cy.visit('/mi-actividad/colaboraciones');

    cy.contains('a', datos.proyecto.titulo).should('be.visible');
    cy.contains('button', `Dar de baja mi colaboración en ${datos.proyecto.titulo}`).should(
      'be.visible'
    );
  });
});
