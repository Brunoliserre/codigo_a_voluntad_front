import { describe, expect, test } from 'vitest';
import { errorDeMuestra } from '../../catalogo/estadosDeConsulta.js';
import { FRASES } from '../../lib/errores.js';
import {
  AccionDeAviso,
  AccionDeAvisoDeNombre,
  MENSAJES,
  aHabilidadNueva,
  aNombreNuevo,
  clasificarErrorDeNombre,
  esMismoNombre,
  esquemaDeNombre,
  avisoDeSesionVencidaDeHabilidad,
  mismaHabilidad,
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

  test('como el backend, el nombre va hasta 100 caracteres; la descripción no tiene tope', () => {
    const largo = esquemaDeHabilidad.safeParse({
      titulo: 'a'.repeat(101),
      descripcion: 'x'.repeat(500),
    });
    expect(largo.success).toBe(false);
    expect(largo.error.issues.map((issue) => issue.message)).toEqual([MENSAJES.tituloLargo]);
    // Se cuenta recortado, como en el backend
    expect(
      esquemaDeHabilidad.safeParse({ titulo: ` ${'a'.repeat(100)} `, descripcion: 'x' }).success
    ).toBe(true);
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

  test('el nombre repetido avisa que puede ser uno que otra habilidad tuvo antes (el código no cambia)', () => {
    for (const mensaje of [MENSAJES.duplicada, MENSAJES.duplicadaAlRenombrar]) {
      expect(mensaje).toMatch(
        /^Ya hay (una|otra) habilidad con ese nombre, o con uno que tuvo antes \(sin contar mayúsculas ni espacios\)\./
      );
    }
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

  test('sin respuesta no afirma si se guardó y ofrece reintentar, como un 5xx', () => {
    expect(clasificarErrorDeHabilidad(errorDeMuestra.corteAlEnviar()).aviso).toMatchObject({
      titulo: FRASES.CORTE_AL_ENVIAR,
      accion: AccionDeAviso.REINTENTAR,
    });
    const servidor = clasificarErrorDeHabilidad(errorDeMuestra.delServidor());
    expect(servidor.aviso).toMatchObject({
      titulo: 'No pudimos agregar la habilidad',
      accion: AccionDeAviso.REINTENTAR,
    });
  });

  test('un 400 sin campos del formulario va en un aviso con la frase y ofrece reintentar', () => {
    const error = errorDeMuestra.conCodigo('DATOS_INVALIDOS');
    error.cuerpo = { errores: [{ campo: 'codigo', mensaje: 'z' }] };
    expect(clasificarErrorDeHabilidad(error)).toEqual({
      tipo: 'aviso',
      aviso: { titulo: error.frase, accion: AccionDeAviso.REINTENTAR },
    });
  });

  test('cada error dice cómo seguir: un 401 lleva a ingresar de nuevo y un 403 al inicio', () => {
    const sinSesion = clasificarErrorDeHabilidad(errorDeMuestra.sinSesion());
    expect(sinSesion).toEqual({ tipo: 'aviso', aviso: avisoDeSesionVencidaDeHabilidad() });
    expect(sinSesion.aviso).toMatchObject({
      titulo: FRASES.SESION_VENCIDA,
      accion: AccionDeAviso.INGRESAR,
    });
    // Ingresar lleva a otra pantalla y el formulario no guarda borrador: se avisa que lo escrito se pierde
    expect(sinSesion.aviso.detalle.join(' ')).toMatch(/no se guarda/);

    const sinPermiso = clasificarErrorDeHabilidad(errorDeMuestra.sinPermiso());
    expect(sinPermiso).toEqual({
      tipo: 'aviso',
      aviso: {
        titulo: FRASES.SIN_PERMISO,
        detalle: ['La habilidad no se agregó.'],
        accion: AccionDeAviso.INICIO,
      },
    });
  });
});

describe('cambio de nombre', () => {
  test('el campo tiene las mismas reglas que el del alta', () => {
    const mensajeDe = (titulo) => esquemaDeNombre.safeParse({ titulo }).error?.issues[0].message;
    expect(mensajeDe('   ')).toBe(MENSAJES.titulo);
    expect(mensajeDe('a'.repeat(101))).toBe(MENSAJES.tituloLargo);
    expect(mensajeDe('Accesibilidad digital')).toBeUndefined();
  });

  test('el cuerpo lleva solo el título recortado', () => {
    expect(aNombreNuevo({ titulo: '  React  ', descripcion: 'No va' })).toEqual({
      titulo: 'React',
    });
  });

  test('el mismo texto no es un cambio; otras mayúsculas o espacios sí', () => {
    expect(esMismoNombre('Accesibilidad web', 'Accesibilidad web')).toBe(true);
    expect(esMismoNombre('accesibilidad web', 'Accesibilidad web')).toBe(false);
    expect(esMismoNombre('Accesibilidad  web', 'Accesibilidad web')).toBe(false);
  });

  test('el 409 va en el nombre con su frase, que dice que es otra habilidad', () => {
    expect(clasificarErrorDeNombre(errorDeMuestra.conCodigo('HABILIDAD_DUPLICADA'))).toEqual({
      tipo: 'campos',
      campos: [{ campo: 'titulo', mensaje: MENSAJES.duplicadaAlRenombrar }],
    });
  });

  test('un 400 del título dice cuál regla falló; uno sin campos del formulario va en un aviso', () => {
    const largo = errorDeMuestra.conCodigo('DATOS_INVALIDOS');
    largo.cuerpo = {
      errores: [{ campo: 'titulo', mensaje: 'Debe tener como máximo 100 caracteres' }],
    };
    expect(clasificarErrorDeNombre(largo).campos).toEqual([
      { campo: 'titulo', mensaje: MENSAJES.tituloLargo },
    ]);

    const delId = errorDeMuestra.conCodigo('DATOS_INVALIDOS');
    delId.cuerpo = { errores: [{ campo: 'id', mensaje: 'Debe ser un id válido' }] };
    expect(clasificarErrorDeNombre(delId)).toMatchObject({
      tipo: 'aviso',
      aviso: { accion: AccionDeAvisoDeNombre.REINTENTAR },
    });
  });

  test('cada error dice cómo seguir', () => {
    const avisoDe = (error) => clasificarErrorDeNombre(error).aviso;
    expect(avisoDe(errorDeMuestra.corteAlEnviar())).toMatchObject({
      titulo: FRASES.CORTE_AL_ENVIAR,
      accion: AccionDeAvisoDeNombre.REINTENTAR,
    });
    expect(avisoDe(errorDeMuestra.delServidor())).toMatchObject({
      titulo: 'No pudimos cambiar el nombre',
      accion: AccionDeAvisoDeNombre.REINTENTAR,
    });
    expect(avisoDe(errorDeMuestra.sinSesion())).toMatchObject({
      titulo: FRASES.SESION_VENCIDA,
      accion: AccionDeAvisoDeNombre.INGRESAR,
    });
    expect(avisoDe(errorDeMuestra.sinPermiso())).toEqual({
      titulo: FRASES.SIN_PERMISO,
      detalle: ['El nombre no se cambió.'],
      accion: AccionDeAvisoDeNombre.INICIO,
    });
    expect(avisoDe(errorDeMuestra.noEncontrado())).toMatchObject({
      titulo: 'Esa habilidad ya no está',
      accion: AccionDeAvisoDeNombre.ACTUALIZAR,
    });
  });
});

test('mismaHabilidad compara los dos textos', () => {
  const rust = { titulo: 'Rust', descripcion: 'Sistemas' };
  expect(mismaHabilidad(rust, { ...rust })).toBe(true);
  expect(mismaHabilidad(rust, { ...rust, descripcion: 'Otra' })).toBe(false);
  expect(mismaHabilidad(rust, null)).toBe(false);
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
