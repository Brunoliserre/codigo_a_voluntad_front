import { z } from 'zod';
import { Modalidad, UnidadCompromiso } from '../../../lib/enums.js';

/**
 * El formulario de alta de un proyecto (ficha bruno-mis-proyectos.md, «Alta»): los valores iniciales, las reglas de
 * cada campo con las frases de la ficha, qué campos tiene cada paso y cómo se arma el cuerpo de POST /proyectos.
 * Funciones puras, sin React.
 *
 * Los valores del formulario son lo que escribe la persona (todo texto, salvo las listas y la casilla): el cuerpo
 * que espera la API sale de `aCuerpo`. Las reglas coinciden con las del backend (src/schemas/proyecto.schema.js y
 * perfil.schema.js); ante la duda manda el backend. Lo que el backend no valida y esta pantalla sí es la fecha de
 * cierre: `crearProyecto` no llama a `busquedaVencida()` de los perfiles, así que una fecha pasada daría 201 con la
 * búsqueda ya vencida.
 *
 * La búsqueda es de cada perfil. El alta pregunta una sola vez («Convocatoria y revisión») y `aCuerpo` la copia a todos
 * los perfiles; después se cambia perfil por perfil en Perfiles y búsquedas.
 */

export const PASOS = Object.freeze({ DATOS: 1, PERFILES: 2, REVISION: 3 });

/** Los campos de cada paso, en el orden en que se ven: el de `trigger` y el del resumen de errores. */
export const CAMPOS_DEL_PASO = Object.freeze({
  [PASOS.DATOS]: ['titulo', 'descripcion', 'enlaceSistema', 'enlaceCodigoFuente'],
  [PASOS.PERFILES]: ['perfiles'],
  [PASOS.REVISION]: ['busquedaAbierta', 'busquedaHasta'],
});

export const perfilVacio = () => ({
  nombre: '',
  cantidad: '',
  unidad: UnidadCompromiso.HORAS_SEMANALES,
  modalidades: [],
  habilidadesRequeridasIds: [],
  habilidadesOpcionalesIds: [],
  cupo: '',
});

/** Si el perfil está tal como lo deja «Agregar otro perfil»: nada escrito ni elegido. */
export const esPerfilVacio = (perfil) => JSON.stringify(perfil) === JSON.stringify(perfilVacio());

export const valoresVacios = () => ({
  titulo: '',
  descripcion: '',
  enlaceSistema: '',
  enlaceCodigoFuente: '',
  perfiles: [perfilVacio()],
  busquedaAbierta: true,
  busquedaHasta: '',
});

/** La fecha de hoy como la escribe un <input type="date"> (año-mes-día, en la zona de la persona). */
export const hoyComoFecha = (ahora = new Date()) => {
  const mes = String(ahora.getMonth() + 1).padStart(2, '0');
  const dia = String(ahora.getDate()).padStart(2, '0');
  return `${ahora.getFullYear()}-${mes}-${dia}`;
};

const esEnlaceValido = (valor) => {
  try {
    const { protocol, hostname } = new URL(valor);
    return (protocol === 'https:' || protocol === 'http:') && hostname.length > 0;
  } catch {
    return false;
  }
};

const esNumero = (valor) => valor.trim() !== '' && Number.isFinite(Number(valor));

const textoRequerido = (mensaje) => z.string().trim().min(1, mensaje);
const enlaceOpcional = () =>
  z
    .string()
    .trim()
    .refine(
      (valor) => valor === '' || esEnlaceValido(valor),
      'Revisá el enlace: tiene que empezar con https:// o http://.'
    );

export const MENSAJES = Object.freeze({
  titulo: 'Escribí un título para el proyecto.',
  descripcion: 'Contá en pocas líneas qué necesita el colectivo.',
  enlace: 'Revisá el enlace: tiene que empezar con https:// o http://.',
  nombre: 'Escribí el nombre del perfil.',
  cantidad: 'Indicá cuántas horas, con un número mayor a 0.',
  modalidades: 'Elegí al menos una modalidad.',
  habilidades: 'Elegí al menos una habilidad requerida.',
  cupo: 'El cupo tiene que ser un número entero, 1 o más. Dejalo vacío si no tiene límite.',
  fecha: 'La fecha de cierre tiene que ser hoy o después.',
  sinPerfiles: 'Agregá al menos un perfil para publicar el proyecto.',
  generico: 'Revisá este dato.',
});

export const esquemaDePerfil = z.object({
  nombre: textoRequerido(MENSAJES.nombre),
  cantidad: z.string().refine((valor) => esNumero(valor) && Number(valor) > 0, MENSAJES.cantidad),
  unidad: z.enum(Object.values(UnidadCompromiso)),
  modalidades: z.array(z.enum(Object.values(Modalidad))).min(1, MENSAJES.modalidades),
  habilidadesRequeridasIds: z.array(z.string()).min(1, MENSAJES.habilidades),
  habilidadesOpcionalesIds: z.array(z.string()),
  cupo: z
    .string()
    .refine(
      (valor) => valor.trim() === '' || (Number.isInteger(Number(valor)) && Number(valor) >= 1),
      MENSAJES.cupo
    ),
});

// Los cuatro campos del paso 1: es lo mismo que se edita después de publicar
const camposDeDatos = () => ({
  titulo: textoRequerido(MENSAJES.titulo),
  descripcion: textoRequerido(MENSAJES.descripcion),
  enlaceSistema: enlaceOpcional(),
  enlaceCodigoFuente: enlaceOpcional(),
});

/** Solo los datos del proyecto (título, descripción y enlaces): lo que se edita después de publicar. */
export const esquemaDeDatos = z.object(camposDeDatos());

/** El esquema de todo el formulario. `hoy` es la fecha mínima de cierre, como la de `hoyComoFecha`. */
export const esquemaDeAlta = (hoy = hoyComoFecha()) =>
  z.object({
    ...camposDeDatos(),
    perfiles: z.array(esquemaDePerfil).min(1, MENSAJES.sinPerfiles),
    busquedaAbierta: z.boolean(),
    busquedaHasta: z.string().refine((valor) => valor === '' || valor >= hoy, MENSAJES.fecha),
  });

/** El paso al que pertenece un campo del formulario (`perfiles.0.cupo` es del paso 2). */
export function pasoDeCampo(campo) {
  const raiz = String(campo).split('.')[0];
  const paso = Object.entries(CAMPOS_DEL_PASO).find(([, campos]) => campos.includes(raiz));
  return paso ? Number(paso[0]) : PASOS.DATOS;
}

/** El índice del perfil de un campo (`perfiles.2.cupo` es 2), o null si no es de un perfil. */
export function perfilDeCampo(campo) {
  const coincide = /^perfiles\.(\d+)(\.|$)/.exec(String(campo));
  return coincide ? Number(coincide[1]) : null;
}

/**
 * Los errores del paso `paso` para esos valores: `[{ campo, mensaje }]` en el orden del formulario, un solo error por
 * campo. Es lo que cuenta el resumen «Revisá 3 campos antes de seguir.».
 */
export function erroresDelPaso(valores, paso, hoy = hoyComoFecha()) {
  const resultado = esquemaDeAlta(hoy).safeParse(valores);
  if (resultado.success) return [];
  const vistos = new Set();
  const errores = [];
  for (const { path, message } of resultado.error.issues) {
    const campo = path.join('.');
    if (pasoDeCampo(campo) !== paso || vistos.has(campo)) continue;
    vistos.add(campo);
    errores.push({ campo, mensaje: message });
  }
  return errores;
}

/**
 * El cuerpo de POST /proyectos desde los valores del formulario. El nombre del perfil va en `descripcion`, la
 * dedicación en `compromiso` y la fecha de cierre al final del día, hora de Argentina (`-03:00`). Lo vacío (los
 * enlaces, el cupo, la fecha) no se manda: el backend lo toma como «sin ese dato».
 */
/**
 * El cuerpo de un perfil para la API (`descripcion`, `compromiso`, `modalidades`, las habilidades y el cupo si lo hay)
 * desde los valores del formulario. Lo usa el alta dentro de `perfiles` y «Agregar un perfil» en POST /proyectos/:id/perfiles.
 */
export const perfilACuerpo = (perfil) => ({
  descripcion: perfil.nombre.trim(),
  compromiso: { unidad: perfil.unidad, cantidad: Number(perfil.cantidad) },
  modalidades: perfil.modalidades,
  habilidadesRequeridasIds: perfil.habilidadesRequeridasIds,
  habilidadesOpcionalesIds: perfil.habilidadesOpcionalesIds,
  ...(perfil.cupo.trim() !== '' && { cupo: Number(perfil.cupo) }),
});

export function aCuerpo(valores) {
  const enlaceSistema = valores.enlaceSistema.trim();
  const enlaceCodigoFuente = valores.enlaceCodigoFuente.trim();
  return {
    titulo: valores.titulo.trim(),
    descripcion: valores.descripcion.trim(),
    ...(enlaceSistema && { enlaceSistema }),
    ...(enlaceCodigoFuente && { enlaceCodigoFuente }),
    perfiles: valores.perfiles.map((perfil) => ({
      ...perfilACuerpo(perfil),
      busquedaAbierta: valores.busquedaAbierta,
      ...(valores.busquedaHasta && { busquedaHasta: `${valores.busquedaHasta}T23:59:59-03:00` }),
    })),
  };
}

/** ¿Hay algo escrito? Un formulario sin tocar no vale la pena guardarlo como borrador. */
export function tieneContenido(valores) {
  const vacios = valoresVacios();
  return JSON.stringify({ ...valores, busquedaAbierta: true }) !== JSON.stringify(vacios);
}
