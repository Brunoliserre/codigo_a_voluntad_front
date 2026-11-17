import { describe, expect, test } from 'vitest';
import { errorDeMuestra } from '../../catalogo/estadosDeConsulta.js';
import { FRASES } from '../../lib/errores.js';
import {
  MENSAJES,
  aHabilidadNueva,
  clasificarErrorDeHabilidad,
  esquemaDeHabilidad,
  ordenarHabilidades,
} from './habilidad.js';
import { Seccion, leerSeccion } from './secciones.js';

describe('esquemaDeHabilidad', () => {
  test('como el backend: los dos textos son obligatorios y no pueden quedar vacíos al recortarlos', () => {
    const resultado = esquemaDeHabilidad.safeParse({ titulo: '   ', descripcion: '' });
    expect(resultado.success).toBe(false);
    const mensajes = Object.fromEntries(
      resultado.error.issues.map((issue) => [issue.path[0], issue.message])
    );
    expect(mensajes).toEqual({ titulo: MENSAJES.titulo, descripcion: MENSAJES.descripcion });
    expect(esquemaDeHabilidad.safeParse({ titulo: 'Rust', descripcion: 'Sistemas' }).success).toBe(
      true
    );
  });

  test('el cuerpo del alta lleva solo los dos textos, recortados', () => {
    expect(aHabilidadNueva({ titulo: ' Rust ', descripcion: ' Sistemas ', otro: 1 })).toEqual({
      titulo: 'Rust',
      descripcion: 'Sistemas',
    });
  });
});

describe('clasificarErrorDeHabilidad', () => {
  test('el 409 va en el nombre, en palabras', () => {
    expect(clasificarErrorDeHabilidad(errorDeMuestra.conCodigo('HABILIDAD_DUPLICADA'))).toEqual({
      tipo: 'campos',
      campos: [{ campo: 'titulo', mensaje: MENSAJES.duplicada }],
    });
  });

  test('un 400 con errores[] marca cada campo una vez', () => {
    const error = errorDeMuestra.conCodigo('DATOS_INVALIDOS');
    error.cuerpo = {
      errores: [
        { campo: 'descripcion', mensaje: 'x' },
        { campo: 'descripcion', mensaje: 'y' },
        { campo: 'codigo', mensaje: 'z' },
      ],
    };
    expect(clasificarErrorDeHabilidad(error)).toEqual({
      tipo: 'campos',
      campos: [{ campo: 'descripcion', mensaje: MENSAJES.descripcion }],
    });
  });

  test('sin respuesta no afirma si se guardó; un 403 es un aviso sin botones; un 5xx ofrece reintentar', () => {
    expect(clasificarErrorDeHabilidad(errorDeMuestra.corteAlEnviar()).aviso.titulo).toBe(
      FRASES.CORTE_AL_ENVIAR
    );
    const sinPermiso = clasificarErrorDeHabilidad(errorDeMuestra.sinPermiso());
    expect(sinPermiso).toEqual({ tipo: 'aviso', aviso: { titulo: FRASES.SIN_PERMISO } });
    const servidor = clasificarErrorDeHabilidad(errorDeMuestra.delServidor());
    expect(servidor.aviso).toMatchObject({
      titulo: 'No pudimos agregar la habilidad.',
      accion: 'reintentar',
    });
  });
});

test('ordenarHabilidades ordena por título sin cambiar la lista recibida', () => {
  const lista = [{ titulo: 'Testing' }, { titulo: 'Bases de datos' }, { titulo: 'Diseño' }];
  expect(ordenarHabilidades(lista).map((h) => h.titulo)).toEqual([
    'Bases de datos',
    'Diseño',
    'Testing',
  ]);
  expect(lista[0].titulo).toBe('Testing');
});

test('leerSeccion: sin valor o con uno que no existe es Colectivos', () => {
  expect(leerSeccion(new URLSearchParams(''))).toBe(Seccion.COLECTIVOS);
  expect(leerSeccion(new URLSearchParams('seccion=otra'))).toBe(Seccion.COLECTIVOS);
  expect(leerSeccion(new URLSearchParams('seccion=habilidades'))).toBe(Seccion.HABILIDADES);
});
