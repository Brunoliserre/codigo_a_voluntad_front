import { describe, expect, test } from 'vitest';
import { ErrorDeApi } from '../../../api/cliente.js';
import { errorDeMuestra } from '../../../catalogo/estadosDeConsulta.js';
import { FRASES, FRASES_POR_CODIGO } from '../../../lib/errores.js';
import { MENSAJES } from './avance.js';
import {
  FRASES_DE_LOGROS,
  avisoDeServidorDeLogro,
  clasificarErrorDeLogro,
  errorAlFinalizar,
} from './avisosDeLogros.js';

const datosInvalidos = (errores) =>
  new ErrorDeApi({
    status: 400,
    codigo: 'DATOS_INVALIDOS',
    frase: FRASES_POR_CODIGO.DATOS_INVALIDOS,
    sinRespuesta: false,
    cuerpo: { status: 'fail', codigo: 'DATOS_INVALIDOS', message: 'x', errores },
  });

const aviso = (error) => {
  const resultado = clasificarErrorDeLogro(error);
  expect(resultado.tipo).toBe('aviso');
  return resultado.aviso;
};

describe('clasificarErrorDeLogro', () => {
  test.each(['PROYECTO_FINALIZADO', 'PROYECTO_MODIFICADO'])(
    'un 409 %s: su frase y «Volver a cargar»',
    (codigo) => {
      expect(aviso(errorDeMuestra.conCodigo(codigo))).toEqual({
        titulo: FRASES_POR_CODIGO[codigo],
        accion: 'recargar',
      });
    }
  );

  test('un 409 sin código: la frase del conflicto y «Volver a cargar»', () => {
    expect(aviso(errorDeMuestra.conEstado(409))).toEqual({
      titulo: FRASES.CONFLICTO_SIN_CODIGO,
      accion: 'recargar',
    });
  });

  test('sin permiso (403): la frase del permiso', () => {
    expect(aviso(errorDeMuestra.sinPermiso())).toEqual({ titulo: FRASES.SIN_PERMISO });
  });

  test('un logro que ya no está (404): dice que no existe y «Volver a cargar»', () => {
    expect(aviso(errorDeMuestra.noEncontrado())).toEqual({
      titulo: FRASES_DE_LOGROS.logroNoExiste,
      accion: 'recargar',
    });
  });

  test('sin respuesta al enviar: no afirma que se guardó y lo escrito sigue', () => {
    expect(aviso(errorDeMuestra.corteAlEnviar())).toEqual({
      titulo: FRASES.CORTE_AL_ENVIAR,
      detalle: ['Lo que escribiste sigue acá.'],
    });
  });

  test('un error del servidor: «No pudimos guardar el logro.», la frase y «Reintentar»', () => {
    expect(aviso(errorDeMuestra.delServidor())).toEqual(avisoDeServidorDeLogro(FRASES.INESPERADO));
    expect(avisoDeServidorDeLogro('x')).toEqual({
      titulo: 'No pudimos guardar el logro.',
      detalle: ['x', 'Lo que escribiste sigue acá.'],
      accion: 'reintentar',
    });
  });

  test('algo que no es un ErrorDeApi dice la frase de error inesperado', () => {
    expect(aviso(new TypeError('x')).detalle[0]).toBe(FRASES.INESPERADO);
  });

  test('un 400 con campos, con el nombre del formulario y la frase de la ficha, sin repetir', () => {
    expect(
      clasificarErrorDeLogro(
        datosInvalidos([
          { campo: 'porcentajeConcrecion', mensaje: 'No puede ser mayor a 100' },
          { campo: 'descripcion', mensaje: 'No puede estar vacío' },
          { campo: 'porcentajeConcrecion', mensaje: 'Debe ser un número' },
          { campo: 'fecha', mensaje: 'Debe ser una fecha ISO' },
        ])
      )
    ).toEqual({
      tipo: 'campos',
      campos: [
        { campo: 'porcentaje', mensaje: MENSAJES.porcentaje },
        { campo: 'descripcion', mensaje: MENSAJES.descripcion },
        { campo: 'fecha', mensaje: MENSAJES.fecha },
      ],
    });
  });

  test('un 400 sin campos que conozcamos dice la frase del error', () => {
    expect(aviso(datosInvalidos(undefined))).toEqual({ titulo: FRASES_POR_CODIGO.DATOS_INVALIDOS });
    expect(aviso(datosInvalidos([{ campo: 'otroCampo', mensaje: 'x' }]))).toEqual({
      titulo: FRASES_POR_CODIGO.DATOS_INVALIDOS,
    });
  });
});

describe('errorAlFinalizar', () => {
  test('el cierre a medias (COLABORACION_MODIFICADA) dice cómo completarlo y pasa a «Finalizar de nuevo»', () => {
    expect(errorAlFinalizar(errorDeMuestra.conCodigo('COLABORACION_MODIFICADA'))).toEqual({
      frase: FRASES_DE_LOGROS.cierreIncompleto,
      repetir: true,
    });
  });

  test('cualquier otro error dice su frase y no cambia el botón', () => {
    expect(errorAlFinalizar(errorDeMuestra.conCodigo('PROYECTO_FINALIZADO'))).toEqual({
      frase: FRASES_POR_CODIGO.PROYECTO_FINALIZADO,
      repetir: false,
    });
    expect(errorAlFinalizar(errorDeMuestra.corteAlEnviar())).toEqual({
      frase: FRASES.CORTE_AL_ENVIAR,
      repetir: false,
    });
    expect(errorAlFinalizar(new TypeError('x'))).toEqual({
      frase: FRASES.INESPERADO,
      repetir: false,
    });
  });
});
