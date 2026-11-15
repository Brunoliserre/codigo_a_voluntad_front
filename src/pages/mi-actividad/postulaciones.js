// Lo que la pantalla Mis postulaciones (N-205) calcula a partir de la lista: contadores, notas de cada tarjeta, la
// página y el orden de la URL. Todo sale del MISMO dato que se dibuja (el sobre paginado de
// usePostulacionesPropias), nunca de otro pedido (U6). Funciones puras, sin React.
//
//   resumenDeEstados(resultados)    // '2 pendientes, 1 aceptada y 1 rechazada'
//   notasDePostulacion(postulacion) // ['El colectivo todavía no respondió. …']
//   leerPagina('3') // 3             leerOrden('antiguos') // 'antiguos'

import { EstadoColaboracion, ORDENES, OrigenBaja, rotulo } from '../../lib/enums.js';
import { numero, plural } from '../../lib/formato.js';

// El orden en que se cuentan: primero lo que espera respuesta
const ESTADOS_EN_ORDEN = Object.freeze([
  EstadoColaboracion.PENDIENTE,
  EstadoColaboracion.ACEPTADA,
  EstadoColaboracion.RECHAZADA,
  EstadoColaboracion.FINALIZADA,
  EstadoColaboracion.CANCELADA,
]);

const formatoLista = new Intl.ListFormat('es-AR', { style: 'long', type: 'conjunction' });

/** `[{ estado, cantidad }]` de los estados que aparecen en la lista, en el orden de lectura. */
export function contarPorEstado(resultados = []) {
  return ESTADOS_EN_ORDEN.map((estado) => ({
    estado,
    cantidad: resultados.filter((postulacion) => postulacion.estado === estado).length,
  })).filter(({ cantidad }) => cantidad > 0);
}

/** «2 pendientes, 1 aceptada y 1 rechazada»: los rótulos son los de EstadoColaboracion (lib/enums.js). */
export function resumenDeEstados(resultados = []) {
  return formatoLista.format(
    contarPorEstado(resultados).map(({ estado, cantidad }) => {
      const nombre = rotulo(EstadoColaboracion, estado).toLowerCase();
      return `${numero(cantidad)} ${plural(cantidad, nombre)}`;
    })
  );
}

/**
 * Qué tramo se ve: `{ desde, hasta, total }` para «Mostrando 1 a 10 de 12 postulaciones». `desde` y `hasta` salen
 * de la página que devolvió la API y de cuántas postulaciones trae.
 */
export function tramoDe(sobre) {
  const desde = (sobre.pagina - 1) * sobre.limite + 1;
  return { desde, hasta: desde + sobre.resultados.length - 1, total: sobre.total };
}

/** Frases de la tarjeta según el estado, la anonimia y quién cerró. Cada una dice lo que pasó, no lo que se espera. */
export function notasDePostulacion({ estado, anonima, bajaPor, motivoBaja }) {
  const notas = [];
  switch (estado) {
    case EstadoColaboracion.PENDIENTE:
      notas.push(
        'El colectivo todavía no respondió. Si te acepta, va a ver tu contacto para coordinar con vos.'
      );
      if (anonima) {
        notas.push(
          'Te postulaste de forma anónima: el colectivo no ve tu nombre hasta que te acepte.'
        );
      }
      break;
    case EstadoColaboracion.ACEPTADA:
      notas.push(
        anonima
          ? 'Te postulaste de forma anónima. Ahora que te aceptaron, el colectivo ve tu nombre y tu contacto para coordinar con vos; en la página pública del proyecto figurás como «Persona anónima».'
          : 'Tu postulación fue aceptada. El colectivo ve tu contacto para coordinar con vos.'
      );
      break;
    case EstadoColaboracion.RECHAZADA:
      notas.push(
        'El colectivo no aceptó esta postulación. No se puede volver a postular a este proyecto.'
      );
      break;
    case EstadoColaboracion.CANCELADA:
      notas.push(
        bajaPor === OrigenBaja.CIERRE_DEL_PROYECTO
          ? 'Se cerró cuando el proyecto finalizó.'
          : 'Retiraste esta postulación.'
      );
      break;
    case EstadoColaboracion.FINALIZADA:
      if (bajaPor === OrigenBaja.CIERRE_DEL_PROYECTO) {
        notas.push('Participaste hasta que el proyecto finalizó.');
      } else if (bajaPor === OrigenBaja.COLABORADORA) {
        notas.push('Diste de baja tu participación.');
      } else if (bajaPor === OrigenBaja.COLECTIVO) {
        notas.push('El colectivo dio de baja tu participación.');
      } else {
        notas.push('Tu participación terminó.');
      }
      if (motivoBaja) notas.push(`Motivo de la baja: ${motivoBaja}`);
      break;
    default:
      break;
  }
  return notas;
}

/** `?pagina=` de la URL: un entero desde 1. Lo que no es un número cuenta como la primera. */
export function leerPagina(valor) {
  const pagina = Math.floor(Number(valor));
  return Number.isFinite(pagina) && pagina >= 1 ? pagina : 1;
}

/** `?orden=` de la URL: uno de ORDENES (lib/enums.js). Lo que no lo es cuenta como el de la API, `recientes`. */
export function leerOrden(valor) {
  return Object.values(ORDENES).includes(valor) ? valor : ORDENES.RECIENTES;
}
