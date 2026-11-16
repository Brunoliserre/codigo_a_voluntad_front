const PREFIJOS_DE_CUENTA = /^(?:https?:\/\/)?(?:www\.)?(?:github|gitlab)\.com\//i;

/**
 * GitHub y GitLab se piden como usuario (decisión 30). Si se pega la dirección entera, se queda con lo que sigue a
 * `github.com/` o `gitlab.com/` hasta la primera `/`, `?` o `#` (propuesta de la ficha). También saca un `@` inicial.
 *
 *   usuarioDeCuenta('https://github.com/anadev/repo?tab=1')  // 'anadev'
 *   usuarioDeCuenta('@anadev')                                // 'anadev'
 *
 * @param {string | undefined} texto
 * @returns {string | undefined} undefined si queda vacío
 */
export function usuarioDeCuenta(texto) {
  const limpio = (texto ?? '').trim();
  const sinPrefijo = PREFIJOS_DE_CUENTA.test(limpio)
    ? limpio.replace(PREFIJOS_DE_CUENTA, '').split(/[/?#]/)[0]
    : limpio;
  const usuario = sinPrefijo.replace(/^@/, '');
  return usuario || undefined;
}

// GitHub: letras, números y guiones sueltos (no al principio, no al final, no dos seguidos), hasta 39
export const USUARIO_GITHUB = /^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$/;
// GitLab: letras, números, guion bajo, punto y guion; empieza con letra, número o guion bajo y no termina en punto
export const USUARIO_GITLAB = /^[A-Za-z0-9_](?:[A-Za-z0-9_.-]{0,253}[A-Za-z0-9_-])?$/;
