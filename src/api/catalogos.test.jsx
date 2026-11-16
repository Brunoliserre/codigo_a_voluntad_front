import { waitFor } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { escenarios } from '../mocks';
import { server } from '../mocks/server.js';
import { renderHookConQuery } from '../test/conQuery.jsx';
import { useHabilidades, useProvincias } from './catalogos.js';

describe('listas de referencia de los filtros', () => {
  test('useHabilidades trae la lista con el código que usan los chips', async () => {
    const { result } = renderHookConQuery(() => useHabilidades());
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data.length).toBeGreaterThan(0);
    expect(result.current.data[0]).toEqual(
      expect.objectContaining({ id: expect.any(String), codigo: expect.any(String) })
    );
  });

  test('useProvincias trae id y nombre', async () => {
    const { result } = renderHookConQuery(() => useProvincias());
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data[0]).toEqual(
      expect.objectContaining({ id: expect.any(String), nombre: expect.any(String) })
    );
  });

  test('con la red caída el error trae la frase lista', async () => {
    server.use(escenarios.errorDeRed('/api/habilidades'));
    const { result } = renderHookConQuery(() => useHabilidades());
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error.frase).toEqual(expect.any(String));
  });
});
