import { describe, expect, test } from 'vitest';
import { escenarios } from './escenarios.js';
import { ID } from './fixtures/index.js';
import { obtener, pedir } from './pedir.js';
import { FRASES, FRASES_POR_CODIGO, fraseDeError } from '../lib/errores.js';
import { server } from './server.js';

describe('escenarios de un endpoint', () => {
  test('vacío: el sobre paginado sin resultados', async () => {
    server.use(escenarios.vacio('/api/proyectos'));

    const { status, cuerpo } = await obtener('/api/proyectos?pagina=1&limite=5');

    expect(status).toBe(200);
    expect(cuerpo).toEqual({ resultados: [], pagina: 1, limite: 5, total: 0, totalPaginas: 0 });
  });

  test('vacío: una lista simple (provincias, perfiles, logros, habilidades, colaboraciones) responde []', async () => {
    server.use(
      escenarios.vacio('/api/provincias'),
      escenarios.vacio('/api/provincias/:id/localidades'),
      escenarios.vacio('/api/proyectos/:id/perfiles'),
      escenarios.vacio('/api/proyectos/:id/logros'),
      escenarios.vacio('/api/habilidades'),
      escenarios.vacio('/api/colaboraciones')
    );

    for (const ruta of [
      '/api/provincias',
      '/api/provincias/14/localidades',
      `/api/proyectos/${ID.proyecto.turnos}/perfiles`,
      `/api/proyectos/${ID.proyecto.turnos}/logros`,
      '/api/habilidades',
      '/api/colaboraciones',
    ]) {
      expect((await obtener(ruta)).cuerpo).toEqual([]);
    }
  });

  test('vacío: colectivos, postulaciones y mensajes responden el sobre paginado (X-02), no una lista', async () => {
    server.use(
      escenarios.vacio('/api/colectivos'),
      escenarios.vacio('/api/proyectos/:id/postulaciones'),
      escenarios.vacio('/api/colaboradoras/:id/postulaciones'),
      escenarios.vacio('/api/colaboradoras/:id/mensajes')
    );

    for (const ruta of [
      '/api/colectivos',
      `/api/proyectos/${ID.proyecto.turnos}/postulaciones`,
      `/api/colaboradoras/${ID.colaboradora.ana}/postulaciones`,
      `/api/colaboradoras/${ID.colaboradora.ana}/mensajes`,
    ]) {
      expect((await obtener(`${ruta}?limite=5`)).cuerpo).toEqual({
        resultados: [],
        pagina: 1,
        limite: 5,
        total: 0,
        totalPaginas: 0,
      });
    }
  });

  test('vacío: colaboradoras y los proyectos de un colectivo siguen con el sobre paginado', async () => {
    server.use(escenarios.vacio('/api/colaboradoras'));

    const { cuerpo } = await obtener('/api/colaboradoras');

    expect(cuerpo).toEqual({ resultados: [], pagina: 1, limite: 10, total: 0, totalPaginas: 0 });
  });

  test('vacío: solo cambia ese endpoint, los demás siguen con los fixtures', async () => {
    server.use(escenarios.vacio('/api/proyectos'));

    const otro = await obtener('/api/colaboradoras');

    expect(otro.cuerpo.total).toBeGreaterThan(0);
  });

  test('error de red: la petición falla sin respuesta', async () => {
    server.use(escenarios.errorDeRed('/api/proyectos'));

    await expect(fetch('/api/proyectos')).rejects.toThrow(TypeError);
  });

  test('401: sin sesión, con codigo NO_AUTENTICADO', async () => {
    server.use(escenarios.sinSesion('/api/proyectos'));

    const { status, cuerpo } = await obtener('/api/proyectos');

    expect(status).toBe(401);
    expect(cuerpo).toMatchObject({ status: 'fail', codigo: 'NO_AUTENTICADO' });
  });

  test('403: sin permiso, con codigo SIN_PERMISO', async () => {
    server.use(escenarios.sinPermiso('/api/proyectos'));

    const { status, cuerpo } = await obtener('/api/proyectos');

    expect(status).toBe(403);
    expect(cuerpo.codigo).toBe('SIN_PERMISO');
  });

  test('404: no encontrado, con codigo NO_ENCONTRADO, en un endpoint con parámetro', async () => {
    server.use(escenarios.noEncontrado('/api/proyectos/:id'));

    const { status, cuerpo } = await obtener(`/api/proyectos/${ID.proyecto.turnos}`);

    expect(status).toBe(404);
    expect(cuerpo.codigo).toBe('NO_ENCONTRADO');
  });

  test('500 y cualquier código del contrato, en un método de escritura', async () => {
    server.use(
      escenarios.errorDelServidor('/api/proyectos'),
      escenarios.conCodigo('/api/proyectos/:id/postulaciones', 'CUPO_COMPLETO', { metodo: 'post' })
    );

    const caido = await obtener('/api/proyectos');
    const lleno = await pedir('POST', `/api/proyectos/${ID.proyecto.turnos}/postulaciones`, {});

    expect(caido).toMatchObject({
      status: 500,
      cuerpo: { status: 'error', codigo: 'ERROR_INTERNO' },
    });
    expect(lleno).toMatchObject({ status: 409, cuerpo: { codigo: 'CUPO_COMPLETO' } });
  });

  test('409 PROYECTO_MODIFICADO: el proyecto cambió por otro pedido, con su codigo y su frase', async () => {
    server.use(escenarios.proyectoModificado('/api/proyectos/:id/logros', { metodo: 'post' }));

    const logro = await pedir('POST', `/api/proyectos/${ID.proyecto.turnos}/logros`, {});

    expect(logro.status).toBe(409);
    expect(logro.cuerpo).toMatchObject({ status: 'fail', codigo: 'PROYECTO_MODIFICADO' });
    expect(typeof logro.cuerpo.message).toBe('string');
    expect(typeof logro.cuerpo.timestamp).toBe('string');
    // Con código manda el código: pide actualizar y revisar, no dice que algo salió mal
    expect(fraseDeError({ codigo: logro.cuerpo.codigo, status: logro.status })).toBe(
      FRASES_POR_CODIGO.PROYECTO_MODIFICADO
    );
  });

  test('conEstado: un 409 sin código, que la pantalla resuelve por el estado', async () => {
    server.use(
      escenarios.conEstado('/api/proyectos/:id/perfiles', 409, {
        metodo: 'post',
        mensaje: 'Otro mensaje',
      })
    );

    const perfil = await pedir('POST', `/api/proyectos/${ID.proyecto.turnos}/perfiles`, {});

    expect(perfil.status).toBe(409);
    expect(perfil.cuerpo).toMatchObject({ status: 'fail', message: 'Otro mensaje' });
    expect(perfil.cuerpo).not.toHaveProperty('codigo');
    expect(fraseDeError({ codigo: perfil.cuerpo.codigo, status: perfil.status })).toBe(
      FRASES.CONFLICTO_SIN_CODIGO
    );
  });

  test('conEstado avisa al armar el escenario si el estado no es un error HTTP', () => {
    expect(() => escenarios.conEstado('/api/proyectos', 200)).toThrow(/200/);
    expect(() => escenarios.conEstado('/api/proyectos', 'x')).toThrow(/x/);
  });

  test('cargando: sin tiempo no responde nunca; con ms responde el handler de base después de la demora', async () => {
    server.use(
      escenarios.cargando('/api/proyectos'),
      escenarios.cargando('/api/colaboradoras', { ms: 30 })
    );

    const nunca = Symbol('sigue cargando');
    const pendiente = Promise.race([
      obtener('/api/proyectos'),
      new Promise((resolver) => setTimeout(() => resolver(nunca), 150)),
    ]);
    const conDemora = performance.now();
    const colectivos = await obtener('/api/colaboradoras');
    const demora = performance.now() - conDemora;

    expect(await pendiente).toBe(nunca);
    expect(colectivos.status).toBe(200);
    expect(colectivos.cuerpo.total).toBeGreaterThan(0);
    expect(demora).toBeGreaterThanOrEqual(25);
  });

  test('un escenario se va solo al terminar el test (resetHandlers): el endpoint vuelve a responder', async () => {
    const { status } = await obtener('/api/proyectos');

    expect(status).toBe(200);
  });

  test('un código o un método que no existen avisan en el momento de armar el escenario', () => {
    expect(() => escenarios.conCodigo('/api/proyectos', 'NO_EXISTE')).toThrow(/NO_EXISTE/);
    expect(() => escenarios.vacio('/api/proyectos', { metodo: 'trace' })).toThrow(/trace/);
  });
});
