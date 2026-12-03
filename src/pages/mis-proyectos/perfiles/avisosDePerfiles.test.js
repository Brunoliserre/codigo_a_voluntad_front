import { describe, expect, test } from 'vitest';
import { ErrorDeApi } from '../../../api/cliente.js';
import { errorDeMuestra } from '../../../catalogo/estadosDeConsulta.js';
import { FRASES, FRASES_POR_CODIGO } from '../../../lib/errores.js';
import { MENSAJES } from '../alta/esquemaDeAlta.js';
import {
  FRASES_DE_PERFILES,
  avisoDeServidorDePerfil,
  clasificarErrorDePerfil,
} from './avisosDePerfiles.js';

const datosInvalidos = (errores) =>
  new ErrorDeApi({
    status: 400,
    codigo: 'DATOS_INVALIDOS',
    frase: FRASES_POR_CODIGO.DATOS_INVALIDOS,
    sinRespuesta: false,
    cuerpo: { status: 'fail', codigo: 'DATOS_INVALIDOS', message: 'x', errores },
  });

const aviso = (error) => {
  const resultado = clasificarErrorDePerfil(error);
  expect(resultado.tipo).toBe('aviso');
  return resultado.aviso;
};

describe('clasificarErrorDePerfil: los 409', () => {
  test('cupo menor que los aceptados: su frase y cómo bajarlo', () => {
    expect(aviso(errorDeMuestra.conCodigo('CUPO_MENOR_QUE_ACEPTADAS'))).toEqual({
      titulo: FRASES_POR_CODIGO.CUPO_MENOR_QUE_ACEPTADAS,
      detalle: ['Para bajarlo, primero desasociá a alguien en Equipo y contactos.'],
    });
  });

  test('un perfil con colaboraciones: solo su frase, recargar no lo arregla', () => {
    expect(aviso(errorDeMuestra.conCodigo('PERFIL_CON_COLABORACIONES'))).toEqual({
      titulo: FRASES_POR_CODIGO.PERFIL_CON_COLABORACIONES,
    });
  });

  test.each(['PROYECTO_FINALIZADO', 'PROYECTO_MODIFICADO'])(
    '%s: su frase y «Volver a cargar»',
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
});

describe('clasificarErrorDePerfil: el resto', () => {
  test('una fecha de cierre vencida (422): su frase', () => {
    expect(aviso(errorDeMuestra.conCodigo('FECHA_DE_CIERRE_VENCIDA'))).toEqual({
      titulo: FRASES_POR_CODIGO.FECHA_DE_CIERRE_VENCIDA,
    });
  });

  test('sin permiso (403): la frase del permiso', () => {
    expect(aviso(errorDeMuestra.sinPermiso())).toEqual({ titulo: FRASES.SIN_PERMISO });
  });

  test('un perfil que ya no está (404): dice que no existe y «Volver a cargar»', () => {
    expect(aviso(errorDeMuestra.noEncontrado())).toEqual({
      titulo: FRASES_DE_PERFILES.perfilNoExiste,
      accion: 'recargar',
    });
  });

  test('sin respuesta al enviar: no afirma que se guardó y lo escrito sigue', () => {
    expect(aviso(errorDeMuestra.corteAlEnviar())).toEqual({
      titulo: FRASES.CORTE_AL_ENVIAR,
      detalle: ['Lo que escribiste sigue acá.'],
    });
  });

  test('un error del servidor: «No pudimos guardar el cambio.», la frase y «Reintentar»', () => {
    expect(aviso(errorDeMuestra.delServidor())).toEqual(avisoDeServidorDePerfil(FRASES.INESPERADO));
    expect(avisoDeServidorDePerfil('x')).toEqual({
      titulo: 'No pudimos guardar el cambio.',
      detalle: ['x', 'Lo que escribiste sigue acá.'],
      accion: 'reintentar',
    });
  });

  test('algo que no es un ErrorDeApi dice la frase de error inesperado', () => {
    expect(aviso(new TypeError('x')).detalle[0]).toBe(FRASES.INESPERADO);
  });
});

describe('clasificarErrorDePerfil: un 400', () => {
  test('con campos, los dice con el nombre del formulario de un perfil y la frase del alta', () => {
    const resultado = clasificarErrorDePerfil(
      datosInvalidos([
        { campo: 'cupo', mensaje: 'Debe ser 1 o más' },
        { campo: 'compromiso.cantidad', mensaje: 'Debe ser mayor a 0' },
        { campo: 'descripcion', mensaje: 'No puede estar vacío' },
        { campo: 'cupo', mensaje: 'Debe ser un número entero' },
      ])
    );

    expect(resultado).toEqual({
      tipo: 'campos',
      campos: [
        { campo: 'cupo', mensaje: MENSAJES.cupo },
        { campo: 'cantidad', mensaje: MENSAJES.cantidad },
        { campo: 'nombre', mensaje: MENSAJES.nombre },
      ],
    });
  });

  test('un campo de una lista cuenta como la lista', () => {
    expect(
      clasificarErrorDePerfil(datosInvalidos([{ campo: 'modalidades.1', mensaje: 'x' }]))
    ).toEqual({
      tipo: 'campos',
      campos: [{ campo: 'modalidades', mensaje: MENSAJES.modalidades }],
    });
  });

  test('sin campos es una habilidad que ya no existe', () => {
    expect(aviso(datosInvalidos(undefined))).toEqual({
      titulo: FRASES_DE_PERFILES.habilidadInexistente,
    });
    expect(aviso(datosInvalidos([]))).toEqual({ titulo: FRASES_DE_PERFILES.habilidadInexistente });
  });
});
