/**
 * Qué página de error corresponde al error de un hook de src/api (ErrorDeApi). Es la regla única que aplica
 * ErrorDePantalla; está aparte, sin React, para que una pantalla que necesita saberlo antes de dibujar (por ejemplo,
 * para no poner su propio título de pestaña) pregunte lo mismo y no repita el `switch`.
 *
 * | `error.status`        | Tipo               | Página        |
 * | --------------------- | ------------------ | ------------- |
 * | 401                   | `'sesion-vencida'` | SesionVencida |
 * | 403                   | `'sin-permiso'`    | SinPermiso    |
 * | 404                   | `'no-existe'`      | NoExiste      |
 * | 400, con la opción    | `'no-existe'`      | NoExiste      |
 * | otro, o ninguno       | `'red'`            | ErrorDeRed    |
 *
 * «Otro» es la red caída (sin `status`), un 5xx, un 400 sin la opción o cualquier error que no es de la API: dice
 * qué pasó con la frase del error y ofrece «Reintentar».
 *
 * `tratar400ComoNoExiste`: un 400 al pedir un recurso por id quiere decir que el id del enlace no tiene la forma de
 * un id (un enlace incompleto). Para la persona es lo mismo que un 404. Es explícito porque un 400 de otro pedido
 * (un filtro mal armado) no es «no existe».
 *
 * @param {{ status?: number } | null | undefined} error
 * @param {{ tratar400ComoNoExiste?: boolean }} [opciones]
 * @returns {'sesion-vencida' | 'sin-permiso' | 'no-existe' | 'red'}
 */
export function tipoDeError(error, { tratar400ComoNoExiste = false } = {}) {
  switch (error?.status) {
    case 401:
      return 'sesion-vencida';
    case 403:
      return 'sin-permiso';
    case 404:
      return 'no-existe';
    case 400:
      return tratar400ComoNoExiste ? 'no-existe' : 'red';
    default:
      return 'red';
  }
}
