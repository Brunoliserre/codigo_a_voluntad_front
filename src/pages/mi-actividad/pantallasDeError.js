// Las tres respuestas que reemplazan a toda la pantalla de Mis postulaciones (lineamientos, sección 4): sesión
// vencida (401), sin permiso (403) y no existe (404). Cada una dice qué pasó y deja un camino de vuelta
// (ErrorPage). Cualquier otro error (red, 500) no reemplaza la pantalla: va en un Banner con «Reintentar».
//
// La vista las dibuja y la página las usa para el título de la pestaña: así el título y el <h1> dicen lo mismo.
// El enganche del 401 con el manejo global (X-09, Tomás) no es de esta pantalla: acá solo se dice qué pasó.

/** @returns {{ tipo: 'sesion-vencida' | 'sin-permiso' | 'no-existe', titulo: string, descripcion: string } | null} */
export function pantallaDeError(error) {
  switch (error?.status) {
    case 401:
      return {
        tipo: 'sesion-vencida',
        titulo: 'Tu sesión venció',
        descripcion:
          'Ingresá de nuevo para ver tus postulaciones. Cuando lo hagas, volvés a esta página.',
      };
    case 403:
      return {
        tipo: 'sin-permiso',
        titulo: 'No tenés permiso para ver tus postulaciones',
        descripcion:
          'Tu cuenta no tiene acceso a esta página. Si creés que es un error, ingresá con otra cuenta o volvé al inicio.',
      };
    case 404:
      return {
        tipo: 'no-existe',
        titulo: 'No encontramos tus postulaciones',
        descripcion:
          'Puede que tu cuenta ya no exista. Podés volver al inicio o explorar proyectos.',
      };
    default:
      return null;
  }
}
