import { describe, expect, test } from 'vitest';
import {
  CodigoDeError,
  FRASES,
  FRASES_POR_CODIGO,
  fraseDeCodigo,
  fraseDeError,
  fraseDeEstado,
} from './errores.js';

// Códigos esperados: copiados de ddsw-martes-2c2026-backend-group-7, rama origin/main (39b0251), archivo
// src/errors/codigos.js (X-03). Si el backend suma o quita uno, revisar la lista.
const DEL_BACKEND = [
  'DATOS_INVALIDOS',
  'JSON_INVALIDO',
  'PEDIDO_INVALIDO',
  'NO_AUTENTICADO',
  'CREDENCIALES_INVALIDAS',
  'SIN_PERMISO',
  'NO_ENCONTRADO',
  'METODO_NO_PERMITIDO',
  'PROYECTO_FINALIZADO',
  'BUSQUEDA_CERRADA',
  'CUPO_COMPLETO',
  'CUPO_MENOR_QUE_ACEPTADAS',
  'PERFIL_CON_COLABORACIONES',
  'EMAIL_EN_USO',
  'HABILIDAD_DUPLICADA',
  'ESTADO_COLABORACION_INVALIDO',
  'COLABORACION_MODIFICADA',
  'PROYECTO_MODIFICADO',
  'POSTULACION_EN_CURSO',
  'POSTULACION_RECHAZADA',
  'POSTULACION_DADA_DE_BAJA',
  'HABILIDAD_INCOMPATIBLE',
  'REFERENCIA_INEXISTENTE',
  'FECHA_DE_CIERRE_VENCIDA',
  'MENSAJERIA_NO_ACEPTADA',
  'MEDIO_PREFERIDO_NO_REGISTRADO',
  'SIN_MEDIOS_DE_CONTACTO',
  'SIN_IDENTIFICACION',
  'CONSENTIMIENTO_INCONSISTENTE',
  'SERVICIO_EXTERNO',
  'SNAPSHOT_NO_DISPONIBLE',
  'ERROR_INTERNO',
];

describe('códigos de error (X-03)', () => {
  test('coinciden con los del backend', () => {
    expect(DEL_BACKEND).toHaveLength(32);
    expect(Object.values(CodigoDeError).sort()).toEqual([...DEL_BACKEND].sort());
    expect(Object.keys(CodigoDeError).sort()).toEqual([...DEL_BACKEND].sort());
    expect(Object.isFrozen(CodigoDeError)).toBe(true);
  });

  test('cada código tiene su frase y no sobra ninguna', () => {
    expect(Object.keys(FRASES_POR_CODIGO).sort()).toEqual([...DEL_BACKEND].sort());
  });
});

describe('fraseDeCodigo', () => {
  test('un código conocido da su frase', () => {
    expect(fraseDeCodigo('CUPO_COMPLETO')).toBe(FRASES_POR_CODIGO.CUPO_COMPLETO);
    expect(fraseDeCodigo(CodigoDeError.EMAIL_EN_USO)).toBe(
      'Ya existe una cuenta con ese email. Iniciá sesión o usá otro email.'
    );
    expect(fraseDeCodigo(CodigoDeError.POSTULACION_EN_CURSO)).toMatch(/postulación en curso/);
  });

  test('PROYECTO_MODIFICADO dice qué pasó y qué hacer, sin jerga ni promesas, y no es la frase inesperada', () => {
    const frase = fraseDeCodigo(CodigoDeError.PROYECTO_MODIFICADO);

    expect(frase).toBe(
      'El proyecto cambió mientras se procesaba el pedido. Actualizá la página, revisá cómo quedó y volvé a intentar.'
    );
    expect(frase).not.toBe(FRASES.INESPERADO);
    expect(frase).not.toMatch(/409|PROYECTO_MODIFICADO|!/);
    // Con código manda el código aunque el estado sea un 409 sin más
    expect(fraseDeError({ codigo: 'PROYECTO_MODIFICADO', status: 409 })).toBe(frase);
  });

  test('un código desconocido da la frase de error inesperado, sin mostrar el código', () => {
    const frase = fraseDeCodigo('CODIGO_QUE_NO_EXISTE');
    expect(frase).toBe(FRASES.INESPERADO);
    expect(frase).not.toContain('CODIGO_QUE_NO_EXISTE');
  });

  test('un código ausente o que no es texto da la frase de error inesperado', () => {
    for (const valor of [undefined, null, '', 409, {}, 'constructor', 'toString']) {
      expect(fraseDeCodigo(valor)).toBe(FRASES.INESPERADO);
    }
    expect(fraseDeCodigo()).toBe(FRASES.INESPERADO);
  });

  test('el error interno del servidor también da la frase inesperada', () => {
    expect(fraseDeCodigo(CodigoDeError.ERROR_INTERNO)).toBe(FRASES.INESPERADO);
  });
});

describe('fraseDeEstado', () => {
  test('distingue 401, 403, 404 y 409', () => {
    expect(fraseDeEstado(401)).toBe(FRASES.SESION_VENCIDA);
    expect(fraseDeEstado(403)).toBe(FRASES.SIN_PERMISO);
    expect(fraseDeEstado(404)).toBe(FRASES.NO_ENCONTRADO);
    expect(fraseDeEstado('404')).toBe(FRASES.NO_ENCONTRADO);
    expect(fraseDeEstado(409)).toBe(FRASES.CONFLICTO_SIN_CODIGO);
  });

  test('un 409 sin código pide revisar cómo quedó sin prometer que ya se recargó, no dice que algo salió mal', () => {
    expect(FRASES.CONFLICTO_SIN_CODIGO).toBe(
      'Alguien cambió esto mientras lo tenías abierto. Revisá cómo quedó antes de seguir.'
    );
    expect(FRASES.CONFLICTO_SIN_CODIGO).not.toBe(FRASES.INESPERADO);
  });

  test('cualquier otro estado o ninguno da la frase inesperada', () => {
    for (const estado of [500, 502, 418, undefined, null, 'x']) {
      expect(fraseDeEstado(estado)).toBe(FRASES.INESPERADO);
    }
  });
});

describe('fraseDeError', () => {
  test('manda el código cuando se conoce, aunque haya estado', () => {
    expect(fraseDeError({ codigo: 'CREDENCIALES_INVALIDAS', status: 401 })).toBe(
      FRASES_POR_CODIGO.CREDENCIALES_INVALIDAS
    );
    expect(fraseDeError({ codigo: 'BUSQUEDA_CERRADA', status: 409 })).toBe(
      FRASES_POR_CODIGO.BUSQUEDA_CERRADA
    );
  });

  test('con un código desconocido o sin código, cae al estado y después a la frase inesperada', () => {
    expect(fraseDeError({ codigo: 'NUEVO_CODIGO', status: 403 })).toBe(FRASES.SIN_PERMISO);
    expect(fraseDeError({ status: 401 })).toBe(FRASES.SESION_VENCIDA);
    expect(fraseDeError({ codigo: 'NUEVO_CODIGO', status: 409 })).toBe(FRASES.CONFLICTO_SIN_CODIGO);
    expect(fraseDeError({ status: 409 })).toBe(FRASES.CONFLICTO_SIN_CODIGO);
    expect(fraseDeError({ codigo: 'NUEVO_CODIGO', status: 500 })).toBe(FRASES.INESPERADO);
    expect(fraseDeError({})).toBe(FRASES.INESPERADO);
    expect(fraseDeError()).toBe(FRASES.INESPERADO);
  });
});

describe('frases generales', () => {
  test('cubren red caída, sesión vencida, sin permiso y no existe', () => {
    expect(FRASES.RED).toMatch(/conectarnos/);
    expect(FRASES.SESION_VENCIDA).toMatch(/sesión venció/);
    expect(FRASES.SIN_PERMISO).toMatch(/permiso/);
    expect(FRASES.NO_ENCONTRADO).toMatch(/No encontramos/);
  });

  test('el corte al enviar no afirma que se guardó ni que no, y dice cómo comprobarlo', () => {
    expect(FRASES.CORTE_AL_ENVIAR).toMatch(/no sabemos si se guardó/i);
    expect(FRASES.CORTE_AL_ENVIAR).toMatch(/Actualizá la página y revisá/);
    expect(FRASES.CORTE_AL_ENVIAR).not.toMatch(/se guardó correctamente|no se guardó/i);
  });
});

describe('todas las frases cumplen las reglas de microcopy', () => {
  const todas = [...Object.entries(FRASES_POR_CODIGO), ...Object.entries(FRASES)];

  test.each(todas)('%s', (_, frase) => {
    // Sin signos de exclamación, códigos crudos (MAYÚSCULAS_CON_GUION), números de estado ni ids
    expect(frase).not.toContain('!');
    expect(frase).not.toMatch(/\b[A-Z]{2,}(_[A-Z]+)+\b/);
    expect(frase).not.toMatch(/\d/);
    // Sin jerga técnica
    expect(frase).not.toMatch(/\b(payload|token|snapshot|JSON|HTTP|API|servidor)\b/i);
    // Voz neutra (D22): nada de «la colaboradora» ni «la voluntaria»
    expect(frase).not.toMatch(/colaboradora|voluntari[ao]/i);
    // Empieza con mayúscula y termina en punto
    expect(frase).toMatch(/^[A-ZÁÉÍÓÚ]/);
    expect(frase).toMatch(/\.$/);
  });
});
