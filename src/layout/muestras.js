import { ID } from '../mocks/fixtures/ids.js';
import { colaboradoras } from '../mocks/fixtures/colaboradoras.js';
import { colectivos } from '../mocks/fixtures/colectivos.js';
import { usuarios } from '../mocks/fixtures/usuarios.js';

/**
 * Sesiones de muestra para las entradas de /catalogo del layout. Salen de los fixtures de src/mocks (N-109): el
 * usuario de GET /api/auth/yo más el `nombre` que se muestra (nickname, o nombre y apellido, o el del colectivo).
 * Solo lo importan los archivos *.catalogo.jsx.
 */
const usuarioDe = (id) => usuarios.find((usuario) => usuario.id === id);
const colaboradoraDe = (id) => colaboradoras.find((colaboradora) => colaboradora.id === id);
const colectivoDe = (id) => colectivos.find((colectivo) => colectivo.id === id);

const ana = colaboradoraDe(ID.colaboradora.ana);
const lucia = colaboradoraDe(ID.colaboradora.lucia);

export const sesionColaboradora = {
  ...usuarioDe(ID.usuario.colaboradoraAna),
  nombre: ana.nickname,
};

export const sesionColaboradoraNombreLargo = {
  ...usuarioDe(ID.usuario.colaboradoraLucia),
  nombre: `${lucia.nombre} ${lucia.apellido}`,
};

export const sesionColectivo = {
  ...usuarioDe(ID.usuario.colectivoComedor),
  nombre: colectivoDe(ID.colectivo.comedor).nombre,
};

export const sesionColectivoNombreLargo = {
  ...usuarioDe(ID.usuario.colectivoHuerta),
  nombre: colectivoDe(ID.colectivo.huerta).nombre,
};

/** Sin `nombre`: el layout muestra el email. */
export const sesionSinNombre = usuarioDe(ID.usuario.colaboradoraAna);
