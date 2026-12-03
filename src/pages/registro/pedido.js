import { Rol, TipoPronombre } from '../../lib/enums.js';
import { usuarioDeCuenta } from './cuentas.js';
import { CAMPO_DE_MEDIO, comoLista } from './reglas.js';

export { usuarioDeCuenta };

// Un texto vacío no viaja: el backend lo toma como «no lo cargó»
const opcional = (texto) => texto?.trim() || undefined;

function perfilDeColaboradora(valores) {
  const mediosDeContacto = Object.entries(CAMPO_DE_MEDIO)
    .filter(([, campo]) => valores[campo]?.trim())
    .map(([tipo, campo]) => ({ tipo, valor: valores[campo].trim() }));
  const pronombres = comoLista(valores.pronombres).map((pronombre) =>
    pronombre === TipoPronombre.OTRO && opcional(valores.otroPronombre)
      ? { pronombre, otroPronombre: opcional(valores.otroPronombre) }
      : { pronombre }
  );
  return {
    nickname: opcional(valores.nickname),
    nombre: opcional(valores.nombre),
    apellido: opcional(valores.apellido),
    presentacion: opcional(valores.presentacion),
    cuentaGithub: usuarioDeCuenta(valores.cuentaGithub),
    cuentaGitlab: usuarioDeCuenta(valores.cuentaGitlab),
    pronombres,
    habilidadIds: comoLista(valores.habilidadIds),
    mediosDeContacto,
    aceptaMensajesInternos: valores.aceptaMensajesInternos,
    aceptaNotificacionesExternas: valores.aceptaNotificacionesExternas,
    medioPreferido: valores.medioPreferido || undefined,
  };
}

function perfilDeColectivo(valores) {
  return {
    nombre: valores.nombre.trim(),
    descripcion: valores.descripcion.trim(),
    tipoColectivo: valores.tipoColectivo,
    localidadId: opcional(valores.localidadId),
  };
}

/**
 * El perfil del body (`colaboradora` o `colectivo`) a partir de los valores del formulario. Mi perfil y Mi
 * organización lo usan para comparar con lo guardado y mandar solo lo que cambió.
 */
export const perfilDe = (rol, valores) =>
  rol === Rol.COLABORADORA ? perfilDeColaboradora(valores) : perfilDeColectivo(valores);

/** El body de POST /api/auth/registro a partir de los valores del formulario. */
export function armarPedido(rol, valores) {
  const base = { tipo: rol, email: valores.email.trim(), password: valores.password };
  return rol === Rol.COLABORADORA
    ? { ...base, colaboradora: perfilDeColaboradora(valores) }
    : { ...base, colectivo: perfilDeColectivo(valores) };
}

// Campo del body (como lo nombra el backend en `errores[].campo`) → campo del formulario
const CAMPO_DEL_FORMULARIO = {
  email: 'email',
  password: 'password',
  'colaboradora.nickname': 'nickname',
  'colaboradora.nombre': 'nombre',
  'colaboradora.apellido': 'apellido',
  'colaboradora.presentacion': 'presentacion',
  'colaboradora.cuentaGithub': 'cuentaGithub',
  'colaboradora.cuentaGitlab': 'cuentaGitlab',
  'colaboradora.habilidadIds': 'habilidadIds',
  'colaboradora.pronombres': 'pronombres',
  'colaboradora.mediosDeContacto': 'medioEmail',
  'colaboradora.aceptaMensajesInternos': 'aceptaMensajesInternos',
  'colaboradora.aceptaNotificacionesExternas': 'aceptaNotificacionesExternas',
  'colaboradora.medioPreferido': 'medioPreferido',
  'colectivo.nombre': 'nombre',
  'colectivo.descripcion': 'descripcion',
  'colectivo.tipoColectivo': 'tipoColectivo',
  'colectivo.localidadId': 'localidadId',
};

/**
 * El campo del formulario que nombra un error de validación del backend (`cuerpo.errores[0].campo`), o null.
 * `colaboradora.mediosDeContacto.1.tipo` cuenta como `colaboradora.mediosDeContacto`. En la edición (PATCH) el backend
 * nombra el campo sin el prefijo: `base` ('colaboradora' o 'colectivo') se lo agrega.
 */
export function campoDelError(cuerpo, base) {
  const nombrado = cuerpo?.errores?.[0]?.campo;
  if (typeof nombrado !== 'string') return null;
  const campo = base ? `${base}.${nombrado}` : nombrado;
  const partes = campo.split('.');
  for (let largo = partes.length; largo > 0; largo -= 1) {
    const clave = partes.slice(0, largo).join('.');
    if (CAMPO_DEL_FORMULARIO[clave]) return CAMPO_DEL_FORMULARIO[clave];
  }
  return null;
}
