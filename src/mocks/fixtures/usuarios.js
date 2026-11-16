import { Rol } from '../dominio.js';
import { ID } from './ids.js';

/**
 * Contraseña de todos los usuarios de prueba (solo existe en los mocks; no es una credencial de nada real).
 * POST /api/auth/login acepta cualquiera de los emails de abajo con esta contraseña.
 */
export const CLAVE_DE_PRUEBA = 'unaClaveSegura';

/**
 * Un usuario de cada rol, más un segundo colectivo y una segunda colaboradora para probar el 403 por dueño.
 * `colectivoId` va en los COLECTIVO y `colaboradoraId` en las COLABORADORA; el otro queda en null, como en la
 * sesión del backend.
 */
export const usuarios = [
  {
    id: ID.usuario.admin,
    email: 'admin@codigoavoluntad.example',
    rol: Rol.ADMIN,
    colectivoId: null,
    colaboradoraId: null,
  },
  {
    id: ID.usuario.colectivoComedor,
    email: 'contacto@comedoralegre.example',
    rol: Rol.COLECTIVO,
    colectivoId: ID.colectivo.comedor,
    colaboradoraId: null,
  },
  {
    id: ID.usuario.colectivoHuerta,
    email: 'huerta@laesperanza.example',
    rol: Rol.COLECTIVO,
    colectivoId: ID.colectivo.huerta,
    colaboradoraId: null,
  },
  {
    id: ID.usuario.colaboradoraAna,
    email: 'ana@mail.com',
    rol: Rol.COLABORADORA,
    colectivoId: null,
    colaboradoraId: ID.colaboradora.ana,
  },
  {
    id: ID.usuario.colaboradoraLucia,
    email: 'lucia.fernandez@mail.com',
    rol: Rol.COLABORADORA,
    colectivoId: null,
    colaboradoraId: ID.colaboradora.lucia,
  },
];

/** Atajos para `entrarComo(...)` (ver ../sesion.js). */
export const USUARIO_POR_CLAVE = Object.freeze({
  admin: ID.usuario.admin,
  colectivo: ID.usuario.colectivoComedor,
  otroColectivo: ID.usuario.colectivoHuerta,
  colaboradora: ID.usuario.colaboradoraAna,
  otraColaboradora: ID.usuario.colaboradoraLucia,
});
