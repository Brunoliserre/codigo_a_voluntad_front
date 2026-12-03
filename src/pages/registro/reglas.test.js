import { describe, expect, test } from 'vitest';
import { Rol } from '../../lib/enums.js';
import { esquemaDePaso, LARGO_MAXIMO, VACIO } from './reglas.js';

// El paso 2 de quien colabora, con un alias para que la identificación no moleste, y lo que cambia cada caso
const errorDe = (campo, valor) => {
  const resultado = esquemaDePaso(Rol.COLABORADORA, 2).safeParse({
    ...VACIO[Rol.COLABORADORA],
    nickname: 'ana',
    [campo]: valor,
  });
  return resultado.success
    ? null
    : resultado.error.issues.find((i) => i.path[0] === campo)?.message;
};

describe('WhatsApp y teléfono para SMS', () => {
  test.each(['+54 9 11 2332-4212', '(011) 4555-1234', '1123324212', '+5491123324212', ''])(
    'acepta %j',
    (numero) => {
      expect(errorDe('medioWhatsapp', numero)).toBeNull();
      expect(errorDe('medioSms', numero)).toBeNull();
    }
  );

  test.each(['11 2332 abcd', 'once 2332-4212', '+54 9 11 2332-4212 int. 3', '54+911'])(
    'rechaza %j: tiene algo que no es parte de un número',
    (numero) => {
      expect(errorDe('medioWhatsapp', numero)).toBe(
        'El número solo puede tener números, espacios, guiones, paréntesis y un + al principio.'
      );
    }
  );

  test.each(['4555-123', '+54 9 11 2332-4212 0000'])(
    'rechaza %j: no tiene entre 8 y 15 dígitos',
    (numero) => {
      expect(errorDe('medioSms', numero)).toBe(
        'Escribí el número con su código de área, por ejemplo +54 9 11 2332-4212.'
      );
    }
  );
});

describe('email de contacto', () => {
  test('vacío está bien: es opcional', () => {
    expect(errorDe('medioEmail', '')).toBeNull();
  });

  test('si se escribe, tiene que ser un email', () => {
    expect(errorDe('medioEmail', 'ana@mail')).toBe(
      'Escribí el email completo, por ejemplo nombre@ejemplo.com.'
    );
    expect(errorDe('medioEmail', 'ana@mail.com')).toBeNull();
  });
});

describe('usuarios de GitHub y GitLab (después de recortar la dirección)', () => {
  test.each(['anadev', 'ana-dev', 'https://github.com/ana-dev', '@anadev'])(
    'GitHub acepta %j',
    (cuenta) => {
      expect(errorDe('cuentaGithub', cuenta)).toBeNull();
    }
  );

  test.each(['ana dev', 'ana_dev', '-anadev', 'ana--dev', 'a'.repeat(40)])(
    'GitHub rechaza %j',
    (cuenta) => {
      expect(errorDe('cuentaGithub', cuenta)).toMatch(/^Escribí solo tu usuario de GitHub/);
    }
  );

  test.each(['ana.dev', 'ana_dev', 'https://gitlab.com/ana.dev/proyecto'])(
    'GitLab acepta %j',
    (cuenta) => {
      expect(errorDe('cuentaGitlab', cuenta)).toBeNull();
    }
  );

  test.each(['ana dev', 'anadev.', '.anadev'])('GitLab rechaza %j', (cuenta) => {
    expect(errorDe('cuentaGitlab', cuenta)).toMatch(/^Escribí solo tu usuario de GitLab/);
  });
});

describe('largos máximos', () => {
  test.each(['nickname', 'nombre', 'apellido', 'otroPronombre', 'presentacion'])(
    '%s avisa el largo máximo',
    (campo) => {
      const largo = LARGO_MAXIMO[campo];
      expect(errorDe(campo, 'a'.repeat(largo))).toBeNull();
      expect(errorDe(campo, 'a'.repeat(largo + 1))).toBe(`Puede tener hasta ${largo} caracteres.`);
    }
  );

  test('el nombre y la descripción del colectivo también', () => {
    const resultado = esquemaDePaso(Rol.COLECTIVO, 2).safeParse({
      ...VACIO[Rol.COLECTIVO],
      nombre: 'a'.repeat(LARGO_MAXIMO.nombreColectivo + 1),
      tipoColectivo: 'ONG',
      descripcion: 'a'.repeat(LARGO_MAXIMO.descripcion + 1),
    });
    expect(resultado.error.issues.map((i) => i.path[0])).toEqual(['nombre', 'descripcion']);
  });
});
