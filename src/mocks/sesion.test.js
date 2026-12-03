import { describe, expect, test } from 'vitest';
import { CLAVE_DE_PRUEBA, ID } from './fixtures/index.js';
import { obtener, pedir } from './pedir.js';
import { entrarComo, salir, usuarioActual } from './sesion.js';

const MENSAJES_DE_ANA = `/api/colaboradoras/${ID.colaboradora.ana}/mensajes`;
const POSTULACIONES_DE_TURNOS = `/api/proyectos/${ID.proyecto.turnos}/postulaciones`;

describe('sesión simulada', () => {
  test('por defecto no hay sesión: /auth/yo y los privados responden 401 con codigo', async () => {
    const yo = await obtener('/api/auth/yo');
    const mensajes = await obtener(MENSAJES_DE_ANA);
    const postulaciones = await obtener(POSTULACIONES_DE_TURNOS);

    expect(usuarioActual()).toBeNull();
    for (const respuesta of [yo, mensajes, postulaciones]) {
      expect(respuesta.status).toBe(401);
      expect(respuesta.cuerpo.codigo).toBe('NO_AUTENTICADO');
    }
  });

  test('entrarComo inicia la sesión y /auth/yo devuelve el usuario con su rol', async () => {
    entrarComo('colaboradora');

    const { status, cuerpo } = await obtener('/api/auth/yo');

    expect(status).toBe(200);
    expect(cuerpo).toEqual({
      id: ID.usuario.colaboradoraAna,
      email: 'ana@mail.com',
      rol: 'COLABORADORA',
      colectivoId: null,
      colaboradoraId: ID.colaboradora.ana,
    });
  });

  test('la sesión de un test no se filtra al siguiente (resetHandlers la borra)', async () => {
    expect(usuarioActual()).toBeNull();
    expect((await obtener('/api/auth/yo')).status).toBe(401);
  });

  test('salir vuelve a los 401', async () => {
    entrarComo('colaboradora');
    salir();

    expect((await obtener(MENSAJES_DE_ANA)).status).toBe(401);
  });

  test('un usuario a medida entra con el rol y el perfil que se le den', async () => {
    entrarComo({ rol: 'COLABORADORA', colaboradoraId: ID.colaboradora.camila });

    const { cuerpo } = await obtener('/api/auth/yo');

    expect(cuerpo).toMatchObject({ rol: 'COLABORADORA', colaboradoraId: ID.colaboradora.camila });
  });

  test('una clave que no existe avisa en vez de dejar al test sin sesión', () => {
    expect(() => entrarComo('nadie')).toThrow(/nadie/);
  });
});

describe('403 por rol y por dueño', () => {
  test('la bandeja es solo de la propia colaboradora: otra colaboradora, un colectivo y un admin reciben 403', async () => {
    for (const quien of ['otraColaboradora', 'colectivo', 'admin']) {
      entrarComo(quien);
      const { status, cuerpo } = await obtener(MENSAJES_DE_ANA);

      expect(status, quien).toBe(403);
      expect(cuerpo.codigo).toBe('SIN_PERMISO');
    }
    entrarComo('colaboradora');
    expect((await obtener(MENSAJES_DE_ANA)).status).toBe(200);
  });

  test('las postulaciones recibidas son solo del colectivo dueño del proyecto', async () => {
    entrarComo('otroColectivo');
    expect((await obtener(POSTULACIONES_DE_TURNOS)).status).toBe(403);

    entrarComo('colaboradora');
    expect((await obtener(POSTULACIONES_DE_TURNOS)).status).toBe(403);

    entrarComo('colectivo');
    expect((await obtener(POSTULACIONES_DE_TURNOS)).status).toBe(200);
  });

  test('crear un proyecto exige rol COLECTIVO y postularse, COLABORADORA', async () => {
    entrarComo('colaboradora');
    expect((await pedir('POST', '/api/proyectos', {})).status).toBe(403);

    entrarComo('colectivo');
    expect((await pedir('POST', POSTULACIONES_DE_TURNOS, {})).status).toBe(403);
  });

  test('el 404 va antes que el 403: un proyecto que no existe responde 404 al colectivo con sesión', async () => {
    entrarComo('colectivo');

    const { status } = await obtener(`/api/proyectos/${ID.inexistente}/postulaciones`);

    expect(status).toBe(404);
  });

  test('el contacto solo lo ve la propia persona o el colectivo dueño de un proyecto donde fue aceptada', async () => {
    const contactoDeAna = `/api/colaboradoras/${ID.colaboradora.ana}/contacto`;
    const contactoDeValentina = `/api/colaboradoras/${ID.colaboradora.valentina}/contacto`;

    expect((await obtener(contactoDeAna)).status).toBe(401);

    entrarComo('colaboradora');
    expect((await obtener(contactoDeAna)).cuerpo.mediosDeContacto).toContainEqual({
      tipo: 'EMAIL',
      valor: 'ana@mail.com',
    });

    entrarComo('colectivo'); // Comedor Alegre: Ana fue aceptada en su proyecto
    expect((await obtener(contactoDeAna)).status).toBe(200);
    // Valentina está pendiente en su proyecto y aceptada en el de otro colectivo
    expect((await obtener(contactoDeValentina)).status).toBe(403);

    entrarComo('admin');
    expect((await obtener(contactoDeAna)).status).toBe(403);
  });
});

describe('auth', () => {
  test('login con los fixtures deja la sesión; con una clave mala responde 401 CREDENCIALES_INVALIDAS', async () => {
    const mala = await pedir('POST', '/api/auth/login', {
      email: 'ana@mail.com',
      password: 'otraClave',
    });
    const buena = await pedir('POST', '/api/auth/login', {
      email: 'ana@mail.com',
      password: CLAVE_DE_PRUEBA,
    });

    expect(mala).toMatchObject({ status: 401, cuerpo: { codigo: 'CREDENCIALES_INVALIDAS' } });
    expect(buena.status).toBe(200);
    expect((await obtener('/api/auth/yo')).cuerpo.id).toBe(ID.usuario.colaboradoraAna);
  });

  test('logout cierra la sesión con 204', async () => {
    entrarComo('colectivo');

    const salida = await pedir('POST', '/api/auth/logout');

    expect(salida).toEqual({ status: 204, cuerpo: null });
    expect((await obtener('/api/auth/yo')).status).toBe(401);
  });

  test('el registro crea la cuenta, deja la sesión y un email repetido responde 409 EMAIL_EN_USO', async () => {
    const cuerpo = {
      tipo: 'COLABORADORA',
      email: 'nueva@mail.com',
      password: 'unaClaveSegura',
      colaboradora: { nickname: 'nueva' },
    };

    const alta = await pedir('POST', '/api/auth/registro', cuerpo);
    const repetido = await pedir('POST', '/api/auth/registro', cuerpo);

    expect(alta.status).toBe(201);
    expect(alta.cuerpo).toMatchObject({ email: 'nueva@mail.com', rol: 'COLABORADORA' });
    expect((await obtener('/api/auth/yo')).cuerpo.email).toBe('nueva@mail.com');
    expect(repetido).toMatchObject({ status: 409, cuerpo: { codigo: 'EMAIL_EN_USO' } });
  });

  test('un registro inválido responde 400 con el detalle del campo', async () => {
    const { status, cuerpo } = await pedir('POST', '/api/auth/registro', {
      tipo: 'COLABORADORA',
      email: 'no-es-un-email',
      password: 'corta',
      colaboradora: { nickname: 'x' },
    });

    expect(status).toBe(400);
    expect(cuerpo.errores.map((e) => e.campo).sort()).toEqual(['email', 'password']);
  });
});

describe('email disponible para registrarse', () => {
  test('responde 200 con disponible, normalizando el email como el registro', async () => {
    const libre = await obtener('/api/auth/email-disponible?email=nueva@mail.com');
    const tomado = await obtener(
      `/api/auth/email-disponible?email=${encodeURIComponent(' ANA@mail.com ')}`
    );

    expect(libre).toMatchObject({
      status: 200,
      cuerpo: { email: 'nueva@mail.com', disponible: true },
    });
    expect(tomado).toMatchObject({
      status: 200,
      cuerpo: { email: 'ana@mail.com', disponible: false },
    });
  });

  test('sin email o con uno inválido responde 400', async () => {
    expect((await obtener('/api/auth/email-disponible')).status).toBe(400);
    expect((await obtener('/api/auth/email-disponible?email=ana')).status).toBe(400);
  });
});
