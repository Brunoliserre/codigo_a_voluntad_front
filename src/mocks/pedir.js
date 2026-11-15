/**
 * Ayuda para los tests de los mocks: hace el pedido a la API simulada y devuelve `{ status, cuerpo }`
 * (`cuerpo` es el JSON, o null si no hay cuerpo, como en el 204).
 *
 * @example
 *   const { status, cuerpo } = await pedir('POST', '/api/proyectos/ID/postulaciones', { perfilId: ID.perfil.turnosFrontend });
 */
export async function pedir(metodo, ruta, cuerpo) {
  const respuesta = await fetch(ruta, {
    method: metodo,
    headers: cuerpo === undefined ? {} : { 'Content-Type': 'application/json' },
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
  });
  const texto = await respuesta.text();
  return { status: respuesta.status, cuerpo: texto ? JSON.parse(texto) : null };
}

export const obtener = (ruta) => pedir('GET', ruta);
