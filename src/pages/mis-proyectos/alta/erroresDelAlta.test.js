import { describe, expect, test } from 'vitest';
import { errorDeMuestra } from '../../../catalogo/estadosDeConsulta.js';
import { ErrorDeApi } from '../../../api/cliente.js';
import { FRASES } from '../../../lib/errores.js';
import { MENSAJES } from './esquemaDeAlta.js';
import { campoDelFormulario, clasificarErrorDeEnvio, mensajeDeCampo } from './erroresDelAlta.js';

const datosInvalidos = (errores) =>
  new ErrorDeApi({
    status: 400,
    codigo: 'DATOS_INVALIDOS',
    frase: 'Hay datos que no son válidos.',
    sinRespuesta: false,
    cuerpo: { status: 'fail', codigo: 'DATOS_INVALIDOS', message: 'Datos inválidos', errores },
  });

describe('campoDelFormulario: el nombre del campo de la API en el formulario', () => {
  test.each([
    ['titulo', 'titulo'],
    ['perfiles.0.descripcion', 'perfiles.0.nombre'],
    ['perfiles.2.compromiso.cantidad', 'perfiles.2.cantidad'],
    ['perfiles.1.compromiso.unidad', 'perfiles.1.unidad'],
    ['perfiles.1.compromiso', 'perfiles.1.cantidad'],
    ['perfiles.0.cupo', 'perfiles.0.cupo'],
    ['perfiles.0.modalidades.1', 'perfiles.0.modalidades'],
    ['perfiles.0.habilidadesRequeridasIds.0', 'perfiles.0.habilidadesRequeridasIds'],
    ['busquedaHasta', 'busquedaHasta'],
  ])('%s es %s', (campoDeLaApi, esperado) => {
    expect(campoDelFormulario(campoDeLaApi)).toBe(esperado);
  });
});

describe('mensajeDeCampo: la frase del formulario, no el message técnico de la API', () => {
  test.each([
    ['titulo', MENSAJES.titulo],
    ['enlaceSistema', MENSAJES.enlace],
    ['perfiles.0.nombre', MENSAJES.nombre],
    ['perfiles.3.cantidad', MENSAJES.cantidad],
    ['perfiles.0.cupo', MENSAJES.cupo],
    ['busquedaHasta', MENSAJES.fecha],
    ['perfiles', MENSAJES.sinPerfiles],
    ['algo.que.no.conocemos', MENSAJES.generico],
  ])('%s', (campo, mensaje) => {
    expect(mensajeDeCampo(campo)).toBe(mensaje);
  });
});

describe('clasificarErrorDeEnvio', () => {
  test('un 400 con errores por campo dice cuáles, ya con el nombre del formulario y sin repetir', () => {
    const resultado = clasificarErrorDeEnvio(
      datosInvalidos([
        { campo: 'perfiles.0.cupo', mensaje: 'Debe ser 1 o más' },
        { campo: 'perfiles.1.compromiso.cantidad', mensaje: 'Debe ser mayor a 0' },
        { campo: 'perfiles.0.cupo', mensaje: 'Debe ser un número entero' },
      ])
    );

    expect(resultado).toEqual({
      tipo: 'campos',
      campos: [
        { campo: 'perfiles.0.cupo', mensaje: MENSAJES.cupo },
        { campo: 'perfiles.1.cantidad', mensaje: MENSAJES.cantidad },
      ],
    });
  });

  test('un 400 sin campos es una habilidad que ya no existe', () => {
    expect(clasificarErrorDeEnvio(datosInvalidos(undefined))).toEqual({ tipo: 'habilidad' });
    expect(clasificarErrorDeEnvio(datosInvalidos([]))).toEqual({ tipo: 'habilidad' });
  });

  test('sin respuesta al enviar es un corte: no se sabe si se guardó', () => {
    expect(clasificarErrorDeEnvio(errorDeMuestra.corteAlEnviar())).toEqual({ tipo: 'corte' });
  });

  test('el resto va con la frase del error, nunca el message del backend', () => {
    expect(clasificarErrorDeEnvio(errorDeMuestra.delServidor())).toEqual({
      tipo: 'otro',
      frase: FRASES.INESPERADO,
    });
    const error = errorDeMuestra.conCodigo('REFERENCIA_INEXISTENTE');
    expect(clasificarErrorDeEnvio(error)).toEqual({ tipo: 'otro', frase: error.frase });
  });

  test('algo que no es un ErrorDeApi dice la frase de error inesperado', () => {
    expect(clasificarErrorDeEnvio(new TypeError('x'))).toEqual({
      tipo: 'otro',
      frase: FRASES.INESPERADO,
    });
  });
});
