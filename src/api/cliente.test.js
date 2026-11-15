import { http, HttpResponse } from 'msw';
import { describe, expect, test } from 'vitest';
import { FRASES, FRASES_POR_CODIGO } from '../lib/errores.js';
import { server } from '../mocks/server.js';
import { aErrorDeApi, api, ErrorDeApi } from './cliente.js';

const rechazo = async (promesa) => {
  try {
    await promesa;
  } catch (error) {
    return error;
  }
  throw new Error('se esperaba un error');
};

describe('cliente de la API (axios)', () => {
  test('pide con base /api y devuelve el JSON en data', async () => {
    const { status, data } = await api.get('/proyectos');
    expect(status).toBe(200);
    expect(data).toBeTruthy();
  });

  test('un error con código trae la frase de ese código, no el message del backend', async () => {
    server.use(
      http.get('/api/proyectos/x', () =>
        HttpResponse.json(
          { status: 404, codigo: 'NO_ENCONTRADO', message: 'Proyecto x no encontrado' },
          { status: 404 }
        )
      )
    );
    const error = await rechazo(api.get('/proyectos/x'));
    expect(error).toBeInstanceOf(ErrorDeApi);
    expect(error).toMatchObject({ status: 404, codigo: 'NO_ENCONTRADO', sinRespuesta: false });
    expect(error.frase).toBe(FRASES_POR_CODIGO.NO_ENCONTRADO);
    expect(error.frase).not.toMatch(/Proyecto x/);
  });

  test('un 409 sin código usa la frase del estado', async () => {
    server.use(
      http.patch('/api/proyectos/x', () =>
        HttpResponse.json({ status: 409, message: 'cambió' }, { status: 409 })
      )
    );
    const error = await rechazo(api.patch('/proyectos/x', {}));
    expect(error).toMatchObject({ status: 409, codigo: null, frase: FRASES.CONFLICTO_SIN_CODIGO });
  });

  test('sin respuesta al leer es un problema de red', async () => {
    server.use(http.get('/api/proyectos', () => HttpResponse.error()));
    const error = await rechazo(api.get('/proyectos'));
    expect(error).toMatchObject({ status: null, sinRespuesta: true, frase: FRASES.RED });
  });

  test('sin respuesta al enviar no afirma si se guardó', async () => {
    server.use(http.post('/api/proyectos', () => HttpResponse.error()));
    const error = await rechazo(api.post('/proyectos', {}));
    expect(error).toMatchObject({ sinRespuesta: true, frase: FRASES.CORTE_AL_ENVIAR });
  });

  test('aErrorDeApi deja pasar un ErrorDeApi y un error raro cae en la inesperada', () => {
    const previo = new ErrorDeApi({
      status: 403,
      codigo: null,
      frase: FRASES.SIN_PERMISO,
      sinRespuesta: false,
      cuerpo: null,
    });
    expect(aErrorDeApi(previo)).toBe(previo);
    expect(aErrorDeApi({ response: { status: 500, data: 'texto' } }).frase).toBe(FRASES.INESPERADO);
  });
});
