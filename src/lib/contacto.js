import { TipoMedioDeContacto } from './enums.js';

/**
 * Cómo se ofrece cada medio de contacto (decisión 33 y ficha de contacto restringido). Lo usan la tarjeta de una
 * postulación aceptada (PostulanteCard) y el bloque de contacto de Equipo y contactos, así los dos arman los enlaces
 * con la misma regla.
 */

// El email llega tal cual lo cargó la persona y el backend no valida su formato (decisión 33). Solo se arma el
// enlace si tiene una sola «@» con algo de cada lado y sin espacios, y cada parte va codificada: así un valor como
// «x@y.com?bcc=otro@z.com» no agrega destinatarios ni texto al correo. Si no pasa, se muestra como texto.
export const hrefDeEmail = (valor) => {
  const partes = valor.split('@');
  if (partes.length !== 2 || !partes[0] || !partes[1] || /\s/.test(valor)) return null;
  return `mailto:${partes.map(encodeURIComponent).join('@')}`;
};

// Cómo se ofrece cada medio (decisión 33, 14/11). EMAIL: la dirección es el enlace, con el nombre completo
// «Escribir a ‹nombre› por email: ‹valor›» (ficha de contacto restringido). WhatsApp y SMS: un enlace que dice qué
// hace («Abrir WhatsApp», «Mandar un SMS») y el número al lado como texto común, para poder copiarlo si el enlace
// no abre la app. Devuelve { href, texto, nombre, numeroAparte } o null si no hay enlace posible (el valor se ve
// como texto). `nombre` es el nombre accesible cuando el texto visible no alcanza; contiene el texto visible.
export const enlaceDeContacto = (medio, quien) => {
  const valor = medio.valor ?? '';
  if (medio.tipo === TipoMedioDeContacto.EMAIL) {
    const href = hrefDeEmail(valor);
    return href
      ? {
          href,
          texto: valor,
          nombre: `Escribir a ${quien} por email: ${valor}`,
          numeroAparte: false,
        }
      : null;
  }
  if (medio.tipo === TipoMedioDeContacto.WHATSAPP) {
    // wa.me pide solo dígitos: sin «+», espacios ni guiones.
    const digitos = valor.replace(/\D/g, '');
    return digitos
      ? {
          href: `https://wa.me/${digitos}`,
          texto: 'Abrir WhatsApp',
          nombre: `Abrir WhatsApp para escribirle a ${quien} (abre otra app o sitio)`,
          numeroAparte: true,
        }
      : null;
  }
  if (medio.tipo === TipoMedioDeContacto.SMS) {
    const numero = valor.replace(/[^\d+]/g, '');
    return numero
      ? {
          href: `sms:${numero}`,
          texto: 'Mandar un SMS',
          nombre: `Mandar un SMS a ${quien}`,
          numeroAparte: true,
        }
      : null;
  }
  return null;
};

// El medio preferido va primero (ficha de contacto restringido); los demás, en el orden de la API.
export const preferidoPrimero = (medios, preferido) => [
  ...medios.filter((medio) => medio.tipo === preferido),
  ...medios.filter((medio) => medio.tipo !== preferido),
];
