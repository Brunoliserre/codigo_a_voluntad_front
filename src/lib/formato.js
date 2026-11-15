// Formatos argentinos (N-113): fechas, números, porcentajes, plurales y los textos de cantidades.
// Todo con Intl, locale es-AR y zona horaria de Buenos Aires, para que la misma fecha se lea igual sin
// importar dónde corra el navegador (lineamientos 5.2, punto 6). Las frases de error están en errores.js.
//
//   fechaCorta('2026-11-14T15:00:00Z')  // '14/11/2026'
//   fechaLarga('2026-11-14')            // '14 de noviembre de 2026'
//   fechaRelativa(fecha, ahora)         // 'hace 2 días'
//   numero(1234)                        // '1.234'
//   porcentaje(40)                      // '40 %'   (con espacio sin corte; recibe de 0 a 100, como la API)
//   cantidadDe(2, 'lugar')              // '2 lugares'
//   textoCupo(2, 3)                     // '2 de 3 lugares ocupados'
//
// Las funciones de fecha aceptan un Date, un número (milisegundos) o un texto: ISO completo
// ('2026-11-14T15:00:00.000Z') o solo la fecha ('2026-11-14', que se toma como ese día en Buenos Aires,
// no como medianoche UTC). Un valor ausente o inválido devuelve '' (la pantalla decide qué mostrar).

import { UnidadCompromiso } from './enums.js';

export const LOCALE = 'es-AR';
export const ZONA_HORARIA = 'America/Argentina/Buenos_Aires';

// Espacio sin corte: «40 %» no se parte en dos renglones
const ESPACIO_SIN_CORTE = ' ';
const MS_POR_DIA = 24 * 60 * 60 * 1000;

const formatoFechaCorta = new Intl.DateTimeFormat(LOCALE, {
  timeZone: ZONA_HORARIA,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});
const formatoFechaLarga = new Intl.DateTimeFormat(LOCALE, {
  timeZone: ZONA_HORARIA,
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});
const formatoPartes = new Intl.DateTimeFormat('en-CA', {
  timeZone: ZONA_HORARIA,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
const formatoRelativo = new Intl.RelativeTimeFormat(LOCALE, { numeric: 'always' });

const SOLO_FECHA = /^(\d{4})-(\d{2})-(\d{2})$/;

const aFecha = (valor) => {
  if (valor === null || valor === undefined || valor === '') return null;
  let fecha;
  if (valor instanceof Date) {
    fecha = valor;
  } else if (typeof valor === 'string' && SOLO_FECHA.test(valor)) {
    const [, anio, mes, dia] = SOLO_FECHA.exec(valor);
    // Mediodía UTC: en Buenos Aires (UTC-3) sigue siendo el mismo día
    fecha = new Date(Date.UTC(Number(anio), Number(mes) - 1, Number(dia), 12));
  } else {
    fecha = new Date(valor);
  }
  return Number.isNaN(fecha.getTime()) ? null : fecha;
};

export const fechaCorta = (valor) => {
  const fecha = aFecha(valor);
  return fecha ? formatoFechaCorta.format(fecha) : '';
};

export const fechaLarga = (valor) => {
  const fecha = aFecha(valor);
  return fecha ? formatoFechaLarga.format(fecha) : '';
};

// Cantidad de días de calendario (en Buenos Aires) entre dos instantes: 0 es el mismo día
const diasDeCalendario = (desde, hasta) => {
  const comoDia = (fecha) => Date.parse(formatoPartes.format(fecha));
  return Math.round((comoDia(hasta) - comoDia(desde)) / MS_POR_DIA);
};

// «hace un momento», «hace 5 minutos», «hace 3 horas», «ayer», «hace 2 días», «dentro de 3 días».
// Pasadas las 4 semanas (en cualquiera de los dos sentidos) se muestra la fecha corta. `ahora` se inyecta
// para poder probarla.
export const fechaRelativa = (valor, ahora = new Date()) => {
  const fecha = aFecha(valor);
  const referencia = aFecha(ahora);
  if (!fecha || !referencia) return '';

  const segundos = Math.round((fecha.getTime() - referencia.getTime()) / 1000);
  const absolutos = Math.abs(segundos);

  if (absolutos < 60) return segundos <= 0 ? 'hace un momento' : 'en un momento';
  if (absolutos < 3600) return formatoRelativo.format(Math.trunc(segundos / 60), 'minute');
  if (absolutos < 86400 && diasDeCalendario(referencia, fecha) === 0) {
    return formatoRelativo.format(Math.trunc(segundos / 3600), 'hour');
  }

  const dias = diasDeCalendario(referencia, fecha);
  if (dias === 0) return 'hoy';
  if (dias === -1) return 'ayer';
  if (dias === 1) return 'mañana';
  if (Math.abs(dias) <= 28) return formatoRelativo.format(dias, 'day');
  return fechaCorta(fecha);
};

const noEsNumero = (valor) =>
  valor === null || valor === undefined || valor === '' || !Number.isFinite(Number(valor));

// «1.234». El es-AR agrupa recién desde cinco cifras, por eso se fuerza el punto desde cuatro
export const numero = (valor, { decimales = 0 } = {}) => {
  if (noEsNumero(valor)) return '';
  return new Intl.NumberFormat(LOCALE, {
    useGrouping: 'always',
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  }).format(Number(valor));
};

// Recibe un valor de 0 a 100, que es lo que manda la API (`porcentajeConcrecion`, `porcentajeActual`) y lo que
// recibe AvanceProyecto, y devuelve «40 %» con un espacio sin corte antes del signo. No es una fracción:
// porcentaje(0.4) es «0 %»
export const porcentaje = (valor, { decimales = 0 } = {}) => {
  if (noEsNumero(valor)) return '';
  return `${numero(valor, { decimales })}${ESPACIO_SIN_CORTE}%`;
};

// Plural simple del español: termina en vocal +s, en «z» cambia a «ces», en otra letra +es.
// Para casos raros se pasa el plural a mano.
const pluralDe = (singular) => {
  if (/[aeiouáéíóú]$/i.test(singular)) return `${singular}s`;
  if (/z$/i.test(singular)) return `${singular.slice(0, -1)}ces`;
  return `${singular}es`;
};

// Solo el sustantivo: plural(1, 'lugar') -> 'lugar', plural(0, 'lugar') -> 'lugares'
export const plural = (cantidad, singular, pluralIrregular) =>
  Number(cantidad) === 1 ? singular : (pluralIrregular ?? pluralDe(singular));

// La cantidad con su sustantivo: cantidadDe(1, 'lugar') -> '1 lugar', cantidadDe(2, 'lugar') -> '2 lugares'
export const cantidadDe = (cantidad, singular, pluralIrregular) =>
  `${numero(cantidad)} ${plural(cantidad, singular, pluralIrregular)}`;

// «2 de 3 lugares ocupados». Un perfil sin cupo (cupo null en el backend) no tiene tope:
// «2 lugares ocupados, sin límite». El número va siempre en texto (lineamientos 3, CupoChip)
export const textoCupo = (ocupados, cupo) => {
  if (cupo === null || cupo === undefined) {
    return `${cantidadDe(ocupados, 'lugar')} ${plural(ocupados, 'ocupado')}, sin límite`;
  }
  return `${numero(ocupados)} de ${cantidadDe(cupo, 'lugar')} ${plural(cupo, 'ocupado')}`;
};

// «Mostrando 1 a 12 de 57 proyectos» (lineamientos 5.2, punto 10). El sustantivo va en singular
export const textoTramo = ({ desde, hasta, total }, singular, pluralIrregular) =>
  `Mostrando ${numero(desde)} a ${numero(hasta)} de ${cantidadDe(total, singular, pluralIrregular)}`;

const UNIDADES_DE_COMPROMISO = {
  [UnidadCompromiso.HORAS_TOTALES]: 'en total',
  [UnidadCompromiso.HORAS_SEMANALES]: 'por semana',
  [UnidadCompromiso.HORAS_MENSUALES]: 'por mes',
};

// «10 horas por semana», «1 hora en total». El compromiso del backend es { cantidad, unidad }
export const textoCompromiso = ({ cantidad, unidad } = {}) => {
  if (noEsNumero(cantidad) || !Object.hasOwn(UNIDADES_DE_COMPROMISO, unidad)) return '';
  return `${cantidadDe(cantidad, 'hora')} ${UNIDADES_DE_COMPROMISO[unidad]}`;
};
