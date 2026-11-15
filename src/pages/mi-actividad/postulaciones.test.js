import { describe, expect, test } from 'vitest';
import { EstadoColaboracion as E, OrigenBaja } from '../../lib/enums.js';
import { postulaciones } from './muestras.js';
import { pantallaDeError } from './pantallasDeError.js';
import {
  contarPorEstado,
  leerOrden,
  leerPagina,
  notasDePostulacion,
  resumenDeEstados,
  tramoDe,
} from './postulaciones.js';

describe('contadores', () => {
  test('cuentan lo que hay en la lista, en el orden de lectura y solo los estados que aparecen', () => {
    expect(contarPorEstado(postulaciones)).toEqual([
      { estado: E.PENDIENTE, cantidad: 2 },
      { estado: E.ACEPTADA, cantidad: 1 },
      { estado: E.RECHAZADA, cantidad: 1 },
      { estado: E.FINALIZADA, cantidad: 1 },
      { estado: E.CANCELADA, cantidad: 1 },
    ]);
    expect(contarPorEstado([])).toEqual([]);
  });

  test('el resumen usa los rótulos de enums.js, en singular o plural', () => {
    expect(resumenDeEstados(postulaciones)).toBe(
      '2 pendientes, 1 aceptada, 1 rechazada, 1 finalizada y 1 cancelada'
    );
    expect(resumenDeEstados(postulaciones.slice(0, 1))).toBe('1 pendiente');
    expect(resumenDeEstados(postulaciones.slice(2, 4))).toBe('1 aceptada y 1 rechazada');
    expect(resumenDeEstados([])).toBe('');
  });

  test('el tramo sale de la página de la API y de cuántas trae', () => {
    const resultados = postulaciones.slice(0, 2);
    expect(tramoDe({ pagina: 1, limite: 10, total: 12, resultados })).toEqual({
      desde: 1,
      hasta: 2,
      total: 12,
    });
    expect(tramoDe({ pagina: 2, limite: 10, total: 12, resultados })).toEqual({
      desde: 11,
      hasta: 12,
      total: 12,
    });
  });
});

describe('notas de cada postulación', () => {
  test('una rechazada habla de vos: «No podés volver a postularte a este proyecto»', () => {
    const [nota] = notasDePostulacion({ estado: E.RECHAZADA, anonima: false });
    expect(nota).toBe(
      'El colectivo no aceptó esta postulación. No podés volver a postularte a este proyecto.'
    );
  });

  test('una pendiente dice que el colectivo no respondió y, si es anónima, que no ve el nombre', () => {
    expect(notasDePostulacion({ estado: E.PENDIENTE, anonima: false })).toHaveLength(1);
    const anonima = notasDePostulacion({ estado: E.PENDIENTE, anonima: true });
    expect(anonima).toHaveLength(2);
    expect(anonima[1]).toMatch(/no ve tu nombre hasta que te acepte/);
  });

  test('una anónima ya aceptada dice que el colectivo ve el nombre y que lo público dice «Persona anónima» (D7)', () => {
    const [nota] = notasDePostulacion({ estado: E.ACEPTADA, anonima: true });
    expect(nota).toMatch(/el colectivo ve tu nombre y tu contacto/);
    expect(nota).toMatch(/«Persona anónima»/);
  });

  test('las cerradas dicen quién las cerró y ninguna muestra un código crudo', () => {
    expect(notasDePostulacion({ estado: E.CANCELADA, bajaPor: null })).toEqual([
      'Retiraste esta postulación.',
    ]);
    expect(
      notasDePostulacion({ estado: E.CANCELADA, bajaPor: OrigenBaja.CIERRE_DEL_PROYECTO })
    ).toEqual(['Se cerró cuando el proyecto finalizó.']);
    expect(
      notasDePostulacion({
        estado: E.FINALIZADA,
        bajaPor: OrigenBaja.COLECTIVO,
        motivoBaja: 'El perfil dejó de ser necesario',
      })
    ).toEqual([
      'El colectivo dio de baja tu participación.',
      'Motivo de la baja: El perfil dejó de ser necesario',
    ]);
    for (const postulacion of postulaciones) {
      for (const nota of notasDePostulacion(postulacion)) {
        expect(nota).not.toMatch(/[A-Z]{3,}_[A-Z_]+|\b(PENDIENTE|CANCELADA|FINALIZADA)\b/);
      }
    }
  });

  test('un estado que no conocemos no rompe nada', () => {
    expect(notasDePostulacion({ estado: 'OTRO' })).toEqual([]);
  });
});

describe('la URL', () => {
  test('la página es un entero desde 1', () => {
    expect(leerPagina('3')).toBe(3);
    expect(leerPagina(null)).toBe(1);
    expect(leerPagina('0')).toBe(1);
    expect(leerPagina('-2')).toBe(1);
    expect(leerPagina('abc')).toBe(1);
    expect(leerPagina('2.7')).toBe(2);
  });

  test('el orden es uno de los de la API; otro valor cuenta como el de la API', () => {
    expect(leerOrden('antiguos')).toBe('antiguos');
    expect(leerOrden('recientes')).toBe('recientes');
    expect(leerOrden('cualquiera')).toBe('recientes');
    expect(leerOrden(null)).toBe('recientes');
  });
});

describe('pantallas de error', () => {
  test('401, 403 y 404 reemplazan la pantalla; lo demás no', () => {
    expect(pantallaDeError({ status: 401 }).tipo).toBe('sesion-vencida');
    expect(pantallaDeError({ status: 403 }).tipo).toBe('sin-permiso');
    expect(pantallaDeError({ status: 404 }).tipo).toBe('no-existe');
    expect(pantallaDeError({ status: 500 })).toBeNull();
    expect(pantallaDeError({ status: null, sinRespuesta: true })).toBeNull();
    expect(pantallaDeError(null)).toBeNull();
  });
});
