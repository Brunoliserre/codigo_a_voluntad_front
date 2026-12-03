import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { beforeAll, describe, expect, test, vi } from 'vitest';
import ProveedorDeConsultas from './api/ProveedorDeConsultas.jsx';
import { crearQueryClientDePrueba } from './api/queryClient.js';
import { Rol } from './lib/enums.js';
import { entrarComo, ID } from './mocks';
import { rutas } from './rutas.jsx';
import SesionProvider from './sesion/SesionProvider.jsx';

/**
 * Test de integración del front: el flujo postularse → aceptar, con la app entera (rutas, TanStack Query, sesión y
 * pantallas reales) y la API simulada con MSW. Es el mismo recorrido que cypress/e2e/postular-y-aceptar.cy.js, pero
 * sin backend: los mocks guardan lo que se escribe (src/mocks/estado.js), así que la postulación que crea un paso
 * es la que acepta el siguiente.
 *
 * Los pasos van en un solo test porque dependen uno del otro y los mocks se reinician entre tests (setup.js).
 * El <main> de cada pantalla se pasa además por axe, como en Landing.test.jsx; el contraste no se mide acá porque
 * jsdom no calcula colores (lo mide Cypress en /catalogo).
 */

// «Tablero de la feria de la vendimia»: activo, sin colaboraciones y con un perfil abierto, sin cupo, que pide
// habilidades que Ana tiene
const PROYECTO = 'Tablero de la feria de la vendimia';
const PERFIL = 'Tablero de puestos para pantalla grande';
const ALIAS = 'anadev';

// Cada persona entra con la sesión del front y la de los mocks (ver src/test/conQuery.jsx)
const entrarComoAna = () => ({ ...entrarComo('colaboradora'), nombre: ALIAS });
const entrarComoLaFeria = () => ({
  ...entrarComo({ rol: Rol.COLECTIVO, colectivoId: ID.colectivo.vendimia }),
  nombre: 'Feria de la vendimia',
});

// Monta la app en `ruta` con la sesión de `usuario`. Cada paso desmonta la anterior, como quien cierra sesión y
// entra con otra cuenta. La caché es nueva en cada montaje, así cada pantalla le pide los datos a la API.
let desmontarAnterior = () => {};
function montar(ruta, usuario) {
  desmontarAnterior();
  const router = createMemoryRouter(rutas, { initialEntries: [ruta] });
  const { unmount } = render(
    <ProveedorDeConsultas client={crearQueryClientDePrueba()}>
      <SesionProvider usuario={usuario}>
        <RouterProvider router={router} />
      </SesionProvider>
    </ProveedorDeConsultas>
  );
  desmontarAnterior = unmount;
  return router;
}

// axe revisa el <main>, que es la pantalla. La cabecera y la barra inferior quedan afuera: en jsdom no se aplica el
// CSS, así que el <nav> «Principal» de escritorio y el del celular se ven los dos a la vez (en el navegador hay uno
// por ancho) y axe marcaría «landmark-unique» por algo que no pasa
async function sinProblemasDeAxe() {
  const { violations } = await axe.run(screen.getByRole('main'), {
    rules: { 'color-contrast': { enabled: false } },
  });
  expect(violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
}

// ScrollRestoration lleva la vista arriba al navegar; jsdom no implementa window.scrollTo.
beforeAll(() => {
  window.scrollTo = vi.fn();
});

describe('postularse y aceptar (integración)', () => {
  test('Ana se postula, el colectivo la acepta y ella ve la colaboración', async () => {
    const user = userEvent.setup();
    const proyectoId = ID.proyecto.feriaVendimia;

    // 1. Ana se postula desde la página del proyecto
    const router = montar(`/proyectos/${proyectoId}`, entrarComoAna());
    await user.click(await screen.findByRole('link', { name: `Postularme a ${PERFIL}` }));
    expect(router.state.location.pathname).toBe(
      `/proyectos/${proyectoId}/postular/${ID.perfil.feriaFrontend}`
    );
    await sinProblemasDeAxe();

    await user.click(await screen.findByRole('button', { name: `Postularme a ${PERFIL}` }));
    expect(await screen.findByText(/Postulación enviada/)).toBeInTheDocument();

    // 2. El colectivo ve la postulación pendiente y la acepta
    montar(`/mis-proyectos/${proyectoId}/postulaciones`, entrarComoLaFeria());
    const aceptar = await screen.findByRole('button', {
      name: `Aceptar la postulación de ${ALIAS} a ${PERFIL}`,
    });
    await sinProblemasDeAxe();

    await user.click(aceptar);
    // El aviso sale en el toast y en la región que lee el lector de pantalla: puede haber más de uno
    expect(
      await screen.findAllByText(`Aceptaste a ${ALIAS} en ${PERFIL}. Ahora ves su contacto.`)
    ).not.toHaveLength(0);
    expect(await screen.findByText(`Contacto de ${ALIAS}`)).toBeInTheDocument();

    // 3. En Equipo y contactos aparece Ana, con su email
    montar(`/mis-proyectos/${proyectoId}/equipo`, entrarComoLaFeria());
    expect(await screen.findByRole('heading', { level: 3, name: ALIAS })).toBeInTheDocument();
    expect(
      await screen.findByRole('link', { name: `Escribir a ${ALIAS} por email: ana@mail.com` })
    ).toHaveAttribute('href', 'mailto:ana@mail.com');
    await sinProblemasDeAxe();

    // 4. Ana ve el proyecto en Mis colaboraciones, con la opción de darse de baja
    montar('/mi-actividad/colaboraciones', entrarComoAna());
    const main = screen.getByRole('main');
    expect(await within(main).findByRole('link', { name: PROYECTO })).toBeInTheDocument();
    expect(
      within(main).getByRole('button', { name: `Dar de baja mi colaboración en ${PROYECTO}` })
    ).toBeInTheDocument();
    await sinProblemasDeAxe();
  });
});
