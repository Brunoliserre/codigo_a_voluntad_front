import { afterEach, describe, expect, test } from 'vitest';
import { CodigoDeError, FRASES, FRASES_POR_CODIGO } from '../../../lib/errores.js';
import { avisoDeEnvio } from './avisosDeMensaje.js';
import {
  borrarBorrador,
  claveDeBorrador,
  guardarBorrador,
  leerBorrador,
} from './borradorDeMensaje.js';
import {
  FRASES_DEL_MENSAJE,
  LARGO_MAXIMO,
  cuerpoDelMensaje,
  esquemaDeMensaje,
  valoresIniciales,
} from './esquemaDeMensaje.js';

const errorDe = (campos) => {
  const resultado = esquemaDeMensaje.safeParse(campos);
  return resultado.success
    ? {}
    : Object.fromEntries(resultado.error.issues.map((i) => [i.path[0], i.message]));
};

describe('esquemaDeMensaje', () => {
  test('pide el proyecto y el mensaje; el perfil es opcional', () => {
    expect(errorDe({ proyectoId: '', perfilId: '', contenido: '   ' })).toEqual({
      proyectoId: FRASES_DEL_MENSAJE.sinProyecto,
      contenido: FRASES_DEL_MENSAJE.sinContenido,
    });
    expect(errorDe({ proyectoId: 'p1', perfilId: '', contenido: 'Hola' })).toEqual({});
  });

  test('cuenta el texto recortado, como el backend, y dice cuántos caracteres sobran', () => {
    expect(
      errorDe({ proyectoId: 'p1', perfilId: '', contenido: `  ${'a'.repeat(1000)}  ` })
    ).toEqual({});
    expect(errorDe({ proyectoId: 'p1', perfilId: '', contenido: 'a'.repeat(1035) })).toEqual({
      contenido: 'El mensaje puede tener hasta 1.000 caracteres. Sacale 35.',
    });
    expect(LARGO_MAXIMO).toBe(1000);
  });

  test('el cuerpo recorta el texto y no manda el perfil vacío', () => {
    expect(cuerpoDelMensaje({ proyectoId: 'p1', perfilId: '', contenido: ' Hola ' })).toEqual({
      proyectoId: 'p1',
      perfilId: undefined,
      contenido: 'Hola',
    });
  });
});

describe('valoresIniciales', () => {
  const proyectos = [
    { id: 'p1', perfiles: [{ id: 'f1' }] },
    { id: 'p2', perfiles: [] },
  ];

  test('con un solo proyecto activo, viene elegido', () => {
    expect(valoresIniciales(null, [proyectos[0]])).toEqual({
      proyectoId: 'p1',
      perfilId: '',
      contenido: '',
    });
  });

  test('con varios, arranca sin elegir', () => {
    expect(valoresIniciales(null, proyectos).proyectoId).toBe('');
  });

  test('repone el borrador, pero descarta un proyecto o un perfil que ya no están', () => {
    expect(
      valoresIniciales({ proyectoId: 'p1', perfilId: 'f1', contenido: 'Hola' }, proyectos)
    ).toEqual({ proyectoId: 'p1', perfilId: 'f1', contenido: 'Hola' });
    expect(
      valoresIniciales({ proyectoId: 'p1', perfilId: 'viejo', contenido: 'Hola' }, proyectos)
    ).toEqual({ proyectoId: 'p1', perfilId: '', contenido: 'Hola' });
    expect(
      valoresIniciales({ proyectoId: 'viejo', perfilId: 'f1', contenido: 'Hola' }, proyectos)
    ).toEqual({ proyectoId: '', perfilId: '', contenido: 'Hola' });
  });
});

describe('borrador', () => {
  const clave = claveDeBorrador('colectivo-1', 'persona-1');
  afterEach(() => window.sessionStorage.clear());

  test('guarda, lee y borra lo escrito', () => {
    guardarBorrador(clave, { proyectoId: 'p1', perfilId: '', contenido: 'Hola' });
    expect(leerBorrador(clave)).toEqual({ proyectoId: 'p1', perfilId: '', contenido: 'Hola' });
    borrarBorrador(clave);
    expect(leerBorrador(clave)).toBeNull();
  });

  test('sin texto no guarda nada', () => {
    guardarBorrador(clave, { proyectoId: 'p1', perfilId: '', contenido: '' });
    expect(leerBorrador(clave)).toBeNull();
  });

  test('un borrador roto se ignora', () => {
    window.sessionStorage.setItem(clave, '{roto');
    expect(leerBorrador(clave)).toBeNull();
  });

  test('es uno por colectivo y por destinataria', () => {
    expect(claveDeBorrador('c1', 'p1')).not.toBe(claveDeBorrador('c1', 'p2'));
    expect(claveDeBorrador('c1', 'p1')).not.toBe(claveDeBorrador('c2', 'p1'));
  });
});

describe('avisoDeEnvio', () => {
  test('sin respuesta no afirma que llegó y ofrece enviar de nuevo', () => {
    const aviso = avisoDeEnvio({ sinRespuesta: true }, 'Ana');
    expect(aviso.titulo).toBe('No sabemos si el mensaje llegó.');
    expect(aviso.accion).toBe('corte');
  });

  test('un 403 pide elegir uno de sus proyectos', () => {
    expect(avisoDeEnvio({ status: 403, frase: FRASES.SIN_PERMISO }, 'Ana')).toEqual({
      titulo: FRASES.SIN_PERMISO,
      detalle: ['Elegí uno de tus proyectos.'],
    });
  });

  test('SIN_MEDIOS_DE_CONTACTO le habla a quien escribe, no a quien tiene el perfil', () => {
    const aviso = avisoDeEnvio(
      { status: 422, codigo: CodigoDeError.SIN_MEDIOS_DE_CONTACTO, frase: 'otra' },
      'Ana'
    );
    expect(aviso.titulo).toMatch(/problema en el perfil de Ana\. El mensaje no se envió\.$/);
  });

  test('un error del servidor conserva lo escrito y ofrece reintentar', () => {
    const aviso = avisoDeEnvio({ status: 500, frase: FRASES.INESPERADO }, 'Ana');
    expect(aviso.accion).toBe('reintentar');
    expect(aviso.detalle).toContain('Lo que escribiste sigue acá.');
  });

  test('el resto usa la frase del código', () => {
    const frase = FRASES_POR_CODIGO[CodigoDeError.MENSAJERIA_NO_ACEPTADA];
    expect(avisoDeEnvio({ status: 422, codigo: 'MENSAJERIA_NO_ACEPTADA', frase }, 'Ana')).toEqual({
      titulo: frase,
    });
  });
});
