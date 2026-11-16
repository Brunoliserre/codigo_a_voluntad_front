import { z } from 'zod';
import { leerPorcentaje, textoPorcentaje } from '../../../components/LogroList/logros.js';
import { cantidadDe } from '../../../lib/formato.js';

/**
 * Lo que «Avance y logros» calcula a partir del proyecto y del formulario de un logro (ficha bruno-logros.md). Funciones
 * puras, sin React.
 *
 * Un logro es `{ id, descripcion, porcentajeConcrecion, fecha }` y el avance del proyecto es el porcentaje del ÚLTIMO
 * logro cargado, no el de la fecha más reciente (como `porcentajeActual` del backend). Por eso al corregir un logro viejo
 * el avance no cambia, y al borrar el último pasa a ser el del anterior.
 */

export const MENSAJES = Object.freeze({
  descripcion: 'Escribí qué se logró.',
  porcentaje: 'Indicá el avance con un número de 0 a 100.',
  fecha: 'Revisá la fecha.',
});

const FORMATO_DE_DIA = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Argentina/Buenos_Aires',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** El día (año-mes-día, como lo escribe un <input type="date">) de una fecha ISO, en la zona de Buenos Aires. */
export const diaDeUnaFecha = (iso) => (iso ? FORMATO_DE_DIA.format(new Date(iso)) : '');

/**
 * La fecha de un logro para la API, desde el día elegido (año-mes-día). Va al mediodía de Argentina, así el día se ve
 * igual en cualquier zona y la fecha larga de la pantalla no se corre al día anterior o al siguiente.
 */
export const fechaParaLaApi = (dia) => (dia ? `${dia}T12:00:00-03:00` : undefined);

/** Los valores iniciales del formulario: los de un logro del DTO del proyecto. */
export const valoresDeLogro = (logro) => ({
  descripcion: logro.descripcion ?? '',
  porcentaje: String(logro.porcentajeConcrecion ?? ''),
  fecha: diaDeUnaFecha(logro.fecha),
});

/** El esquema del formulario de un logro, con las frases de la ficha. */
export const esquemaDeLogro = z.object({
  descripcion: z.string().trim().min(1, MENSAJES.descripcion),
  porcentaje: z.string().refine((valor) => {
    const numero = leerPorcentaje(valor);
    return numero !== null && numero <= 100;
  }, MENSAJES.porcentaje),
  fecha: z.string(),
});

/**
 * El cuerpo de PATCH /proyectos/:id/logros/:logroId: solo lo que cambió respecto de `logro`. Vacío si no cambió nada.
 * Una fecha vaciada no se manda: la API no sabe «sin fecha» en un logro, y sin fecha al cargar toma la de hoy.
 */
export function aCambiosDeLogro(valores, logro) {
  const actuales = valoresDeLogro(logro);
  const cambios = {};
  const descripcion = valores.descripcion.trim();
  if (descripcion !== actuales.descripcion.trim()) cambios.descripcion = descripcion;
  const porcentaje = leerPorcentaje(valores.porcentaje);
  if (porcentaje !== null && porcentaje !== Number(actuales.porcentaje)) {
    cambios.porcentajeConcrecion = porcentaje;
  }
  if (valores.fecha && valores.fecha !== actuales.fecha)
    cambios.fecha = fechaParaLaApi(valores.fecha);
  return cambios;
}

export const hayCambiosDeLogro = (valores, logro) =>
  Object.keys(aCambiosDeLogro(valores, logro)).length > 0;

/** Si ese logro es el último cargado: el que da el avance del proyecto. */
export const esElUltimo = (logros, logro) => (logros ?? []).at(-1)?.id === logro.id;

/**
 * El aviso (no un error) de un porcentaje menor que el avance actual: «Es menos que el avance actual (60 %). Si lo
 * guardás, el avance del proyecto baja a 40 %.». Solo corresponde si lo que se guarda cambia el avance, o sea al cargar
 * un logro o al corregir el último; null si no hay nada que avisar.
 */
export function avisoDePorcentajeMenor(porcentajeEscrito, avanceActual) {
  const escrito = leerPorcentaje(porcentajeEscrito);
  if (escrito === null || escrito > 100 || escrito >= avanceActual) return null;
  return `Es menos que el avance actual (${textoPorcentaje(avanceActual)}). Si lo guardás, el avance del proyecto baja a ${textoPorcentaje(escrito)}.`;
}

/**
 * Lo que el diálogo de borrar agrega sobre el avance: si es el último cargado, el avance pasa a ser el del anterior (o
 * vuelve a 0 % si era el único); si no, no cambia y no hay nota.
 */
export function notaDeBorrarUnLogro(logros, logro) {
  if (!esElUltimo(logros, logro)) return null;
  const anterior = logros.at(-2);
  return anterior
    ? `El avance del proyecto pasa a ser el del logro anterior (${textoPorcentaje(anterior.porcentajeConcrecion)}).`
    : 'El avance del proyecto vuelve a 0 %.';
}

/** «Cargaste el logro. El avance del proyecto es 60 %.» */
export const textoDeLogroCargado = (porcentaje) =>
  `Cargaste el logro. El avance del proyecto es ${textoPorcentaje(porcentaje)}.`;

/**
 * Las consecuencias de finalizar que cuenta el diálogo (el texto de la maqueta, congelado por D10 hasta que Tomás confirme
 * X-07). La segunda va solo si hay postulaciones pendientes: «Las 4 postulaciones pendientes se cierran sin aceptar.».
 */
export function consecuenciasDeFinalizar(pendientes) {
  const consecuencias = ['Se cierra la convocatoria y no se reciben más postulaciones.'];
  if (pendientes > 0) {
    consecuencias.push(
      pendientes === 1
        ? 'La postulación pendiente se cierra sin aceptar.'
        : `Las ${cantidadDe(pendientes, 'postulación pendiente', 'postulaciones pendientes')} se cierran sin aceptar.`
    );
  }
  consecuencias.push('El proyecto queda como finalizado, con sus logros a la vista.');
  return consecuencias;
}

export const AVISO_DEL_ULTIMO_LOGRO =
  'Si querés dejar un último logro, como «Sistema en producción», cargalo antes de finalizar: después los logros ya no cambian.';
