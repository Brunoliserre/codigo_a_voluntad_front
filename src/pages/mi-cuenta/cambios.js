import { Rol, TipoPronombre } from '../../lib/enums.js';
import { perfilDe } from '../registro/pedido.js';
import { CAMPO_DE_MEDIO, comoLista } from '../registro/reglas.js';

/**
 * Mi perfil y Mi organización (fichas tomas-mi-perfil.md y tomas-mi-organizacion.md): los valores del formulario desde
 * lo guardado y el cuerpo del PATCH con solo lo que cambió. Funciones puras, sin React.
 *
 * Los valores del formulario son los mismos del registro (src/pages/registro/reglas.js), así la pantalla reusa sus
 * pasos y sus reglas. Para comparar, lo guardado y lo escrito pasan por el mismo `perfilDe` del registro
 * (src/pages/registro/pedido.js): un texto vacío es `undefined`, GitHub y GitLab quedan como usuario y los medios como
 * lista. Lo que cambió se manda; un texto que se vacía va como `null`, que en el PATCH lo borra.
 */

// --- Quien colabora ---

const TEXTOS = ['nickname', 'nombre', 'apellido', 'presentacion', 'cuentaGithub', 'cuentaGitlab'];
const LISTAS = ['pronombres', 'habilidadIds', 'mediosDeContacto'];
const BOOLEANOS = ['aceptaMensajesInternos', 'aceptaNotificacionesExternas'];

/** Los valores de cada tipo de medio: el primero va al campo; los demás, si hay, se quitan al guardar. */
function mediosPorCampo(contacto) {
  const porCampo = {};
  for (const { tipo, valor } of contacto?.mediosDeContacto ?? []) {
    const campo = CAMPO_DE_MEDIO[tipo];
    if (campo) (porCampo[campo] ??= []).push(valor);
  }
  return porCampo;
}

/**
 * Los valores del formulario de Mi perfil desde el perfil público (GET /colaboradoras/:id) y su contacto
 * (GET /colaboradoras/:id/contacto), que trae los valores de los medios.
 */
export function valoresDeColaboradora(perfil, contacto) {
  const medios = mediosPorCampo(contacto);
  const otro = perfil.pronombres.find((p) => p.pronombre === TipoPronombre.OTRO);
  return {
    nickname: perfil.nickname ?? '',
    nombre: perfil.nombre ?? '',
    apellido: perfil.apellido ?? '',
    pronombres: perfil.pronombres.map((p) => p.pronombre),
    otroPronombre: otro?.otroPronombre ?? '',
    presentacion: perfil.presentacion ?? '',
    habilidadIds: perfil.habilidades.map((habilidad) => habilidad.id),
    cuentaGithub: perfil.cuentaGithub ?? '',
    cuentaGitlab: perfil.cuentaGitlab ?? '',
    medioEmail: medios.medioEmail?.[0] ?? '',
    medioWhatsapp: medios.medioWhatsapp?.[0] ?? '',
    medioSms: medios.medioSms?.[0] ?? '',
    aceptaMensajesInternos: perfil.aceptaMensajesInternos,
    aceptaNotificacionesExternas: perfil.aceptaNotificacionesExternas,
    medioPreferido: perfil.medioPreferido ?? '',
  };
}

/**
 * Lo guardado con la forma de `perfilDe`, para comparar. Los medios van TODOS, como están guardados: si había dos del
 * mismo tipo, la lista del formulario (uno por tipo) ya es distinta y guardar quita los de más.
 */
export function guardadoDeColaboradora(perfil, contacto) {
  return {
    ...perfilDe(Rol.COLABORADORA, valoresDeColaboradora(perfil, contacto)),
    mediosDeContacto: (contacto?.mediosDeContacto ?? []).map(({ tipo, valor }) => ({
      tipo,
      valor,
    })),
  };
}

/** Una lista sin importar el orden: las casillas se agregan en el orden en que se marcan. */
const comoConjunto = (lista = []) =>
  JSON.stringify(lista.map((item) => JSON.stringify(item)).sort());

/** El cuerpo de PATCH /colaboradoras/:id: solo lo que cambió respecto de `guardado`. Vacío si no cambió nada. */
export function cambiosDeColaboradora(valores, guardado) {
  const nuevo = perfilDe(Rol.COLABORADORA, valores);
  const cambios = {};
  for (const campo of [...TEXTOS, 'medioPreferido']) {
    if ((nuevo[campo] ?? null) !== (guardado[campo] ?? null)) cambios[campo] = nuevo[campo] ?? null;
  }
  for (const campo of LISTAS) {
    if (comoConjunto(nuevo[campo]) !== comoConjunto(guardado[campo])) cambios[campo] = nuevo[campo];
  }
  for (const campo of BOOLEANOS) {
    if (nuevo[campo] !== guardado[campo]) cambios[campo] = nuevo[campo];
  }
  return cambios;
}

/**
 * La nota de cada medio repetido (ficha, «Medios repetidos»): `{ medioEmail: 'También tenías … ; al guardar se
 * quita.' }`. Solo los campos con valores de más. Desde la decisión 58 el backend ya no acepta dos del mismo tipo, pero
 * un perfil guardado antes puede tenerlos.
 */
export function avisosDeMediosRepetidos(contacto) {
  const avisos = {};
  for (const [campo, valores] of Object.entries(mediosPorCampo(contacto))) {
    const demas = valores.slice(1);
    if (demas.length === 0) continue;
    const lista =
      demas.length === 1 ? demas[0] : `${demas.slice(0, -1).join(', ')} y ${demas.at(-1)}`;
    avisos[campo] =
      `También tenías ${lista}; al guardar se ${demas.length === 1 ? 'quita' : 'quitan'}.`;
  }
  return avisos;
}

// --- El colectivo ---

/** Los valores del formulario de Mi organización desde GET /colectivos/:id. */
export const valoresDeColectivo = (colectivo) => ({
  nombre: colectivo.nombre ?? '',
  tipoColectivo: colectivo.tipoColectivo ?? '',
  descripcion: colectivo.descripcion ?? '',
  provinciaId: colectivo.ubicacion?.provincia?.id ?? '',
  localidadId: colectivo.ubicacion?.localidad?.id ?? '',
});

/** Lo guardado con la forma de `perfilDe`, para comparar. */
export const guardadoDeColectivo = (colectivo) =>
  perfilDe(Rol.COLECTIVO, valoresDeColectivo(colectivo));

/**
 * El cuerpo de PATCH /colectivos/:id: solo lo que cambió. Sin localidad va `localidadId: null`, que pasa el colectivo a
 * alcance nacional.
 */
export function cambiosDeColectivo(valores, guardado) {
  const nuevo = perfilDe(Rol.COLECTIVO, valores);
  const cambios = {};
  for (const campo of ['nombre', 'descripcion', 'tipoColectivo']) {
    if (nuevo[campo] !== guardado[campo]) cambios[campo] = nuevo[campo];
  }
  if ((nuevo.localidadId ?? null) !== (guardado.localidadId ?? null)) {
    cambios.localidadId = nuevo.localidadId ?? null;
  }
  return cambios;
}

// --- Los dos ---

const CAMBIOS = {
  [Rol.COLABORADORA]: cambiosDeColaboradora,
  [Rol.COLECTIVO]: cambiosDeColectivo,
};

/** El cuerpo del PATCH del rol: solo lo que cambió. */
export const cambiosDe = (rol, valores, guardado) => CAMBIOS[rol](valores, guardado);

/**
 * Si la persona editó algo, comparando el formulario con cómo arrancó. No es lo mismo que «hay cambios»: los medios
 * repetidos hacen que guardar cambie algo sin que la persona haya tocado nada, y eso no cuenta para el aviso de salida
 * ni para el borrador (ficha de Mi perfil).
 */
export function editoAlgo(valores, iniciales) {
  return Object.keys(iniciales).some((campo) => {
    const actual = valores[campo];
    const inicial = iniciales[campo];
    if (Array.isArray(inicial)) return comoConjunto(comoLista(actual)) !== comoConjunto(inicial);
    return actual !== inicial;
  });
}
