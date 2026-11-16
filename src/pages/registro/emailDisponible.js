import { api } from '../../api/cliente.js';

/**
 * GET /api/auth/email-disponible?email=…: si todavía no hay una cuenta con ese email. El registro pregunta al terminar
 * el paso 1, para avisar antes de pedir el perfil. El backend normaliza el email como al registrar.
 *
 * @param {string} email
 * @returns {Promise<boolean>} Rechaza con el ErrorDeApi del cliente si la consulta falla.
 */
export async function emailDisponible(email) {
  const { data } = await api.get('/auth/email-disponible', { params: { email } });
  return data.disponible;
}
