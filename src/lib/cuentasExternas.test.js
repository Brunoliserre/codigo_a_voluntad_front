import { describe, expect, test } from 'vitest';
import { enlaceDeCuenta, usuarioDeCuenta } from './cuentasExternas.js';

describe('usuarioDeCuenta', () => {
  test.each([
    ['anadev', 'anadev'],
    ['  anadev  ', 'anadev'],
    ['@anadev', 'anadev'],
    ['https://github.com/anadev', 'anadev'],
    ['github.com/anadev/', 'anadev'],
    ['https://www.GitHub.com/anadev/repo?tab=1', 'anadev'],
    ['https://github.com/anadev#readme', 'anadev'],
  ])('GitHub: «%s» → «%s»', (valor, usuario) => {
    expect(usuarioDeCuenta(valor, 'GITHUB')).toBe(usuario);
  });

  test('GitLab usa su propio dominio', () => {
    expect(usuarioDeCuenta('https://gitlab.com/tomi_node', 'GITLAB')).toBe('tomi_node');
    // Una dirección de otro servicio no se recorta: se toma tal cual
    expect(usuarioDeCuenta('https://gitlab.com/tomi_node', 'GITHUB')).toBe(
      'https://gitlab.com/tomi_node'
    );
  });

  test.each([null, undefined, '', '   ', '@', 'https://github.com/'])(
    'sin usuario («%s») devuelve null',
    (valor) => {
      expect(usuarioDeCuenta(valor, 'GITHUB')).toBeNull();
    }
  );
});

describe('enlaceDeCuenta', () => {
  test('arma el enlace con el usuario', () => {
    expect(enlaceDeCuenta('GITHUB', 'https://github.com/anadev')).toEqual({
      usuario: 'anadev',
      nombre: 'GitHub',
      href: 'https://github.com/anadev',
    });
    expect(enlaceDeCuenta('GITLAB', 'tomi_node').href).toBe('https://gitlab.com/tomi_node');
  });

  test('un usuario con caracteres que no puede tener se muestra sin enlace', () => {
    expect(enlaceDeCuenta('GITHUB', 'ana dev')).toEqual({
      usuario: 'ana dev',
      nombre: 'GitHub',
      href: null,
    });
    expect(enlaceDeCuenta('GITHUB', 'javascript:alert(1)').href).toBeNull();
  });

  test('sin cuenta devuelve null', () => {
    expect(enlaceDeCuenta('GITHUB', null)).toBeNull();
  });
});
