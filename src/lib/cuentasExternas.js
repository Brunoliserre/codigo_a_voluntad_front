/**
 * Cuentas de GitHub y GitLab de una persona (decisión 30, 14/11/2026). En el backend `cuentaGithub` y `cuentaGitlab`
 * son texto libre: el registro pide solo el usuario («Solo tu usuario, sin la dirección.») y el perfil público arma
 * el enlace. Si el valor guardado ya es una dirección (perfiles viejos o de la seed), se toma solo el usuario.
 *
 * Regla (propuesta de la ficha de registro, no decidida en el detalle): se queda con lo que sigue a `github.com/` o
 * `gitlab.com/` hasta la primera `/`, `?` o `#`. Un `@` adelante se descarta («@anadev» → «anadev»). El registro de
 * Tomás puede usar `usuarioDeCuenta` para recortar antes de enviar, así las dos pantallas aplican la misma regla.
 *
 *   usuarioDeCuenta('https://github.com/anadev?tab=repos', 'GITHUB')  // 'anadev'
 *   enlaceDeCuenta('GITLAB', 'tomi_node')  // { usuario: 'tomi_node', href: 'https://gitlab.com/tomi_node', nombre: 'GitLab' }
 */

export const SERVICIOS = Object.freeze({
  GITHUB: Object.freeze({ nombre: 'GitHub', dominio: 'github.com' }),
  GITLAB: Object.freeze({ nombre: 'GitLab', dominio: 'gitlab.com' }),
});

// Lo que puede tener un usuario de GitHub o GitLab: letras, números, guiones, puntos y guiones bajos. Lo demás no se
// usa para armar un enlace (se muestra como texto).
const USUARIO_VALIDO = /^[A-Za-z0-9._-]+$/;

/**
 * El usuario a partir de lo que guardó la persona, o null si no queda nada.
 * @param {string | null | undefined} valor
 * @param {keyof typeof SERVICIOS} servicio
 */
export function usuarioDeCuenta(valor, servicio) {
  let texto = (valor ?? '').trim();
  const { dominio } = SERVICIOS[servicio];
  const posicion = texto.toLowerCase().indexOf(`${dominio}/`);
  if (posicion !== -1) {
    texto = texto.slice(posicion + dominio.length + 1).split(/[/?#]/)[0];
  }
  texto = texto.replace(/^@/, '').trim();
  return texto === '' ? null : texto;
}

/**
 * El enlace al perfil externo: `{ usuario, href, nombre }`. `href` es null si el usuario tiene caracteres que no
 * puede tener (se muestra como texto, sin enlace). Devuelve null si no hay cuenta.
 * @param {keyof typeof SERVICIOS} servicio
 * @param {string | null | undefined} valor
 */
export function enlaceDeCuenta(servicio, valor) {
  const usuario = usuarioDeCuenta(valor, servicio);
  if (!usuario) return null;
  const { nombre, dominio } = SERVICIOS[servicio];
  return {
    usuario,
    nombre,
    href: USUARIO_VALIDO.test(usuario) ? `https://${dominio}/${usuario}` : null,
  };
}
