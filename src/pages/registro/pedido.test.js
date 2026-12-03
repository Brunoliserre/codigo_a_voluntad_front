import { describe, expect, test } from 'vitest';
import { Rol } from '../../lib/enums.js';
import { armarPedido, campoDelError, usuarioDeCuenta } from './pedido.js';
import { comoLista, esquemaDePaso, mediosCargados, VACIO } from './reglas.js';

describe('usuarioDeCuenta (decisión 30)', () => {
  test.each([
    ['anadev', 'anadev'],
    ['  anadev  ', 'anadev'],
    ['@anadev', 'anadev'],
    ['https://github.com/anadev', 'anadev'],
    ['github.com/anadev/repo?tab=repositories', 'anadev'],
    ['https://www.gitlab.com/anadev#perfil', 'anadev'],
    ['http://GitHub.com/AnaDev/', 'AnaDev'],
  ])('%j → %j', (texto, usuario) => {
    expect(usuarioDeCuenta(texto)).toBe(usuario);
  });

  test.each(['', '   ', undefined, 'https://github.com/'])('%j queda sin cuenta', (texto) => {
    expect(usuarioDeCuenta(texto)).toBeUndefined();
  });
});

describe('armarPedido', () => {
  test('una persona que colabora: solo lo cargado, con los medios como lista', () => {
    const pedido = armarPedido(Rol.COLABORADORA, {
      ...VACIO[Rol.COLABORADORA],
      email: ' ana@mail.com ',
      password: 'unaClaveSegura',
      nickname: 'anadev',
      pronombres: ['ELLA', 'OTRO'],
      otroPronombre: 'ella/elle',
      cuentaGithub: 'https://github.com/anadev',
      medioWhatsapp: ' +5491123324212 ',
      aceptaMensajesInternos: true,
      medioPreferido: 'WHATSAPP',
      habilidadIds: ['h1'],
    });

    expect(pedido).toEqual({
      tipo: Rol.COLABORADORA,
      email: 'ana@mail.com',
      password: 'unaClaveSegura',
      colaboradora: {
        nickname: 'anadev',
        nombre: undefined,
        apellido: undefined,
        presentacion: undefined,
        cuentaGithub: 'anadev',
        cuentaGitlab: undefined,
        pronombres: [{ pronombre: 'ELLA' }, { pronombre: 'OTRO', otroPronombre: 'ella/elle' }],
        habilidadIds: ['h1'],
        mediosDeContacto: [{ tipo: 'WHATSAPP', valor: '+5491123324212' }],
        aceptaMensajesInternos: true,
        aceptaNotificacionesExternas: false,
        medioPreferido: 'WHATSAPP',
      },
    });
  });

  test('un colectivo sin ubicación no manda localidadId (alcance nacional)', () => {
    const pedido = armarPedido(Rol.COLECTIVO, {
      ...VACIO[Rol.COLECTIVO],
      email: 'huerta@sur.org',
      password: 'unaClaveSegura',
      nombre: ' Huerta Sur ',
      tipoColectivo: 'ONG',
      descripcion: 'Una huerta comunitaria',
    });

    expect(pedido.colectivo).toEqual({
      nombre: 'Huerta Sur',
      descripcion: 'Una huerta comunitaria',
      tipoColectivo: 'ONG',
      localidadId: undefined,
    });
  });
});

describe('campoDelError', () => {
  test.each([
    [{ errores: [{ campo: 'email' }] }, 'email'],
    [{ errores: [{ campo: 'colaboradora.nickname' }] }, 'nickname'],
    [{ errores: [{ campo: 'colaboradora.mediosDeContacto.1.tipo' }] }, 'medioEmail'],
    [{ errores: [{ campo: 'colectivo.localidadId' }] }, 'localidadId'],
    [{ errores: [{ campo: 'algo.que.no.existe' }] }, null],
    [{}, null],
    [null, null],
  ])('%j → %j', (cuerpo, campo) => {
    expect(campoDelError(cuerpo)).toBe(campo);
  });
});

test('mediosCargados ignora los campos vacíos o con espacios', () => {
  expect(mediosCargados({ medioEmail: 'a@b.org', medioWhatsapp: '  ', medioSms: '' })).toEqual([
    'EMAIL',
  ]);
});

describe('grupos de casillas (pronombres y habilidades)', () => {
  test.each([
    [
      ['a', 'b'],
      ['a', 'b'],
    ],
    ['a', ['a']],
    [false, []],
    [undefined, []],
    ['', []],
  ])('comoLista(%j) → %j', (valor, resultado) => {
    expect(comoLista(valor)).toEqual(resultado);
  });

  test('el paso 2 avanza aunque react-hook-form dé false mientras registra las casillas', () => {
    const valores = {
      ...VACIO[Rol.COLABORADORA],
      nickname: 'ana',
      habilidadIds: false,
      pronombres: false,
    };

    expect(esquemaDePaso(Rol.COLABORADORA, 2).safeParse(valores).success).toBe(true);
  });

  test('armarPedido manda listas aunque el formulario tenga un valor suelto', () => {
    const pedido = armarPedido(Rol.COLABORADORA, {
      ...VACIO[Rol.COLABORADORA],
      email: 'ana@mail.com',
      password: 'unaClaveSegura',
      nickname: 'ana',
      habilidadIds: 'h1',
      pronombres: false,
    });

    expect(pedido.colaboradora.habilidadIds).toEqual(['h1']);
    expect(pedido.colaboradora.pronombres).toEqual([]);
  });
});
