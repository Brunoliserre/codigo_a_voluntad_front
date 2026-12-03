// Textos del registro que usan varios archivos. Los de validación están en reglas.js; los de error de la API, en
// src/lib/errores.js.

/** Sin datos de Geo (503) o sin conexión al pedir la ubicación: se puede seguir sin ella (propuesta de la ficha). */
export const AVISO_SIN_UBICACION =
  'No pudimos cargar las localidades. Podés seguir sin ubicación: el colectivo figura con alcance nacional.';

/** Un 400 del backend que nombra un campo (no debería pasar: el front valida lo mismo). Propuesta. */
export const DATO_RECHAZADO = 'Revisá este dato: no lo pudimos guardar así.';

/** Corte de conexión al crear la cuenta: no se sabe si se creó (lineamientos, sección 4). Propuesta. */
export const CORTE_AL_CREAR = {
  titulo: 'No sabemos si se creó la cuenta',
  consejo:
    'Antes de volver a intentar, probá ingresar con ese email: si entra, la cuenta ya está creada.',
};

/** Sin datos de Geo al editar el colectivo: la ubicación queda como estaba (ficha de Mi organización). Propuesta. */
export const AVISO_SIN_UBICACION_AL_EDITAR =
  'No pudimos cargar las localidades. El resto de los datos se puede guardar igual; la ubicación queda como estaba.';

/** Título y botón del paso 2 según el rol. */
export const PASO_DE_PERFIL = {
  COLABORADORA: { titulo: 'Tu perfil', siguiente: 'Siguiente: tu perfil' },
  COLECTIVO: { titulo: 'El colectivo', siguiente: 'Siguiente: el colectivo' },
};
