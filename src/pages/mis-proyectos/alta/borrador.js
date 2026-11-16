import { perfilVacio, valoresVacios } from './esquemaDeAlta.js';

/**
 * El borrador del alta (ficha bruno-mis-proyectos.md, desvíos): si la persona sale del alta a mitad de camino (otro
 * destino de la barra, «atrás» del navegador, una sesión vencida), lo escrito queda en sessionStorage y se ofrece al
 * volver a «Nuevo proyecto». Vive solo en esa pestaña y se borra al publicar. Hay un borrador por colectivo.
 *
 * Todo con try/catch: sessionStorage puede no estar (ventana privada, datos bloqueados) y la pantalla anda igual.
 */

export const claveDeBorrador = (colectivoId) =>
  `borrador-alta-proyecto:${colectivoId ?? 'sin-colectivo'}`;

const texto = (valor) => (typeof valor === 'string' ? valor : '');
const lista = (valor) => (Array.isArray(valor) ? valor.filter((v) => typeof v === 'string') : []);

// Lo guardado puede venir de una versión anterior de la pantalla o estar roto: se queda con lo que entiende y
// completa el resto con los valores vacíos, para que el formulario nunca reciba un campo `undefined`
function normalizar(guardado) {
  const base = valoresVacios();
  if (!guardado || typeof guardado !== 'object') return base;
  const perfiles = Array.isArray(guardado.perfiles)
    ? guardado.perfiles
        .filter((perfil) => perfil && typeof perfil === 'object')
        .map((perfil) => ({
          nombre: texto(perfil.nombre),
          cantidad: texto(perfil.cantidad),
          unidad: texto(perfil.unidad) || perfilVacio().unidad,
          modalidades: lista(perfil.modalidades),
          habilidadesRequeridasIds: lista(perfil.habilidadesRequeridasIds),
          habilidadesOpcionalesIds: lista(perfil.habilidadesOpcionalesIds),
          cupo: texto(perfil.cupo),
        }))
    : [];
  return {
    titulo: texto(guardado.titulo),
    descripcion: texto(guardado.descripcion),
    enlaceSistema: texto(guardado.enlaceSistema),
    enlaceCodigoFuente: texto(guardado.enlaceCodigoFuente),
    perfiles: perfiles.length > 0 ? perfiles : base.perfiles,
    busquedaAbierta:
      typeof guardado.busquedaAbierta === 'boolean' ? guardado.busquedaAbierta : true,
    busquedaHasta: texto(guardado.busquedaHasta),
  };
}

/** El borrador guardado, o null si no hay (o no se puede leer). */
export function leerBorrador(clave) {
  try {
    const guardado = window.sessionStorage.getItem(clave);
    return guardado ? normalizar(JSON.parse(guardado)) : null;
  } catch {
    return null;
  }
}

export function guardarBorrador(clave, valores) {
  try {
    window.sessionStorage.setItem(clave, JSON.stringify(valores));
  } catch {
    // Sin sessionStorage no hay borrador, y el alta sigue funcionando
  }
}

export function borrarBorrador(clave) {
  try {
    window.sessionStorage.removeItem(clave);
  } catch {
    // Ídem
  }
}
