// Enums del dominio con sus rótulos en español (N-112, D12).
//
// Los valores son idénticos a los del backend (src/domain/ de ddsw-martes-2c2026-backend-group-7, rama
// origin/main, 39b0251): son lo que viaja por la API y no se traducen. Los rótulos son lo que ve la persona, en voz neutra
// (D22). Ninguna pantalla escribe un valor ni un rótulo a mano: usa estas constantes.
//
//   import { EstadoColaboracion, rotulo, opciones, tono } from '../lib/enums.js';
//   rotulo(EstadoColaboracion, postulacion.estado);   // 'Pendiente'
//   opciones(TipoColectivo);                          // [{ valor: 'FUNDACION', rotulo: 'Fundación' }, …]
//   tono(EstadoColaboracion, postulacion.estado);     // 'atencion', para <StatusPill tono=…>
//   rotuloDeColaboracion(estado, bajaPor);            // para el colectivo: 'Retirada', 'Dada de baja', …
//
// Nombres (D30): el dominio va en español como en el backend. `Estado` del backend, que es el estado de
// un proyecto, acá se llama `EstadoProyecto` para no confundirlo con el de una colaboración.
//
// Un valor que el backend agregue y acá todavía no exista no rompe la pantalla: `rotulo` devuelve
// ROTULO_DESCONOCIDO y `tono` devuelve 'neutro', nunca el valor crudo. El test de cada enum avisa si los
// valores del backend cambian.

// Tonos de StatusPill. El color acompaña, pero el estado siempre va en palabras (lineamientos 6.1).
export const Tono = Object.freeze({
  NEUTRO: 'neutro',
  POSITIVO: 'positivo',
  ATENCION: 'atencion',
  NEGATIVO: 'negativo',
  INFORMATIVO: 'informativo',
});

export const ROTULO_DESCONOCIDO = 'Sin especificar';

// src/domain/proyecto/estado.js
export const EstadoProyecto = Object.freeze({
  FINALIZADO: 'FINALIZADO',
  ACTIVO: 'ACTIVO',
  PAUSADO: 'PAUSADO',
  CANCELADO: 'CANCELADO',
});

// src/domain/colaboracion/estado-colaboracion.js
export const EstadoColaboracion = Object.freeze({
  PENDIENTE: 'PENDIENTE',
  ACEPTADA: 'ACEPTADA',
  RECHAZADA: 'RECHAZADA',
  FINALIZADA: 'FINALIZADA',
  CANCELADA: 'CANCELADA',
});

// src/domain/colaboracion/estado-colaboracion.js: las colaboraciones que cuentan como participación
export const ESTADOS_DE_PARTICIPACION = Object.freeze([
  EstadoColaboracion.ACEPTADA,
  EstadoColaboracion.FINALIZADA,
]);

// src/domain/colaboracion/estado-colaboracion.js
export const OrigenBaja = Object.freeze({
  COLECTIVO: 'COLECTIVO',
  COLABORADORA: 'COLABORADORA',
  CIERRE_DEL_PROYECTO: 'CIERRE_DEL_PROYECTO',
});

// src/domain/colaboradora/tipo-pronombre.js
export const TipoPronombre = Object.freeze({
  EL: 'EL',
  ELLA: 'ELLA',
  ELLE: 'ELLE',
  OTRO: 'OTRO',
});

// src/domain/colaboradora/tipo-medio-de-contacto.js
export const TipoMedioDeContacto = Object.freeze({
  EMAIL: 'EMAIL',
  WHATSAPP: 'WHATSAPP',
  SMS: 'SMS',
});

// src/domain/colectivo/tipo-colectivo.js
export const TipoColectivo = Object.freeze({
  FUNDACION: 'FUNDACION',
  ASOCIACION_BARRIAL: 'ASOCIACION_BARRIAL',
  ONG: 'ONG',
  ASAMBLEA: 'ASAMBLEA',
});

// src/domain/compromiso/unidad-compromiso.js
export const UnidadCompromiso = Object.freeze({
  HORAS_TOTALES: 'HORAS_TOTALES',
  HORAS_SEMANALES: 'HORAS_SEMANALES',
  HORAS_MENSUALES: 'HORAS_MENSUALES',
});

// src/domain/perfil/modalidad.js
export const Modalidad = Object.freeze({
  GRATUITA: 'GRATUITA',
  CON_INCENTIVO: 'CON_INCENTIVO',
  CONTRATACION_EVENTUAL: 'CONTRATACION_EVENTUAL',
});

// src/domain/mensajeria/estado-de-envio.js
export const EstadoDeEnvio = Object.freeze({
  ENVIADO: 'ENVIADO',
  FALLIDO: 'FALLIDO',
});

// src/domain/mensajeria/estado-entrega-externa.js
export const EstadoEntregaExterna = Object.freeze({
  NO_APLICA: 'NO_APLICA',
  ENVIADA: 'ENVIADA',
  FALLIDA: 'FALLIDA',
});

// src/domain/usuario/rol.js
export const Rol = Object.freeze({
  COLECTIVO: 'COLECTIVO',
  COLABORADORA: 'COLABORADORA',
  ADMIN: 'ADMIN',
});

// src/schemas/comunes.schema.js: el `?orden=` de los listados paginados. Con el nombre del backend (ORDENES) y,
// como allá, la clave en mayúsculas y el valor en minúsculas. `recientes` es el que aplica la API si no se manda
// `?orden=`: lo último dado de alta primero
export const ORDENES = Object.freeze({
  RECIENTES: 'recientes',
  ANTIGUOS: 'antiguos',
});

// src/schemas/proyecto.schema.js: los proyectos admiten, además de esos dos, `titulo` (de la A a la Z, sin
// distinguir mayúsculas ni acentos), `avance` (el que más avanzó primero) y `cierre` (la convocatoria que vence
// primero; después los que no tienen fecha y al final los que ya la vencieron). Solo GET /proyectos y
// GET /colectivos/:id/proyectos: los demás listados siguen aceptando solo recientes y antiguos.
export const ORDENES_DE_PROYECTOS = Object.freeze({
  ...ORDENES,
  TITULO: 'titulo',
  AVANCE: 'avance',
  CIERRE: 'cierre',
});

// Rótulos por enum. El orden de cada objeto es el orden en que `opciones` los ofrece a un Select
// (el que mejor se lee, no el del backend). `tonos` solo está en los enums que se muestran en un StatusPill.
const definiciones = new Map();

const definir = (enumeracion, rotulos, tonos) => {
  const lista = Object.entries(rotulos).map(([valor, texto]) =>
    Object.freeze({ valor, rotulo: texto })
  );
  definiciones.set(
    enumeracion,
    Object.freeze({
      rotulos: Object.freeze({ ...rotulos }),
      tonos: Object.freeze({ ...tonos }),
      opciones: Object.freeze(lista),
    })
  );
};

definir(
  EstadoProyecto,
  {
    ACTIVO: 'Activo',
    PAUSADO: 'Pausado',
    FINALIZADO: 'Finalizado',
    CANCELADO: 'Cancelado',
  },
  {
    ACTIVO: Tono.POSITIVO,
    PAUSADO: Tono.ATENCION,
    FINALIZADO: Tono.INFORMATIVO,
    CANCELADO: Tono.NEGATIVO,
  }
);

definir(
  EstadoColaboracion,
  {
    PENDIENTE: 'Pendiente',
    ACEPTADA: 'Aceptada',
    RECHAZADA: 'Rechazada',
    FINALIZADA: 'Finalizada',
    CANCELADA: 'Cancelada',
  },
  {
    PENDIENTE: Tono.ATENCION,
    ACEPTADA: Tono.POSITIVO,
    RECHAZADA: Tono.NEGATIVO,
    FINALIZADA: Tono.INFORMATIVO,
    CANCELADA: Tono.NEUTRO,
  }
);

definir(OrigenBaja, {
  COLECTIVO: 'Baja del colectivo',
  COLABORADORA: 'Baja de la persona',
  CIERRE_DEL_PROYECTO: 'Cierre del proyecto',
});

definir(TipoPronombre, {
  EL: 'Él',
  ELLA: 'Ella',
  ELLE: 'Elle',
  OTRO: 'Otro',
});

definir(TipoMedioDeContacto, {
  EMAIL: 'Email',
  WHATSAPP: 'WhatsApp',
  SMS: 'Mensaje de texto (SMS)',
});

definir(TipoColectivo, {
  FUNDACION: 'Fundación',
  ASOCIACION_BARRIAL: 'Asociación barrial',
  ONG: 'ONG',
  ASAMBLEA: 'Asamblea',
});

definir(UnidadCompromiso, {
  HORAS_SEMANALES: 'Horas por semana',
  HORAS_MENSUALES: 'Horas por mes',
  HORAS_TOTALES: 'Horas en total',
});

definir(Modalidad, {
  GRATUITA: 'Gratuita',
  CON_INCENTIVO: 'Con incentivo',
  CONTRATACION_EVENTUAL: 'Contratación eventual',
});

definir(
  EstadoDeEnvio,
  {
    ENVIADO: 'Enviado',
    FALLIDO: 'No se pudo enviar',
  },
  {
    ENVIADO: Tono.POSITIVO,
    FALLIDO: Tono.NEGATIVO,
  }
);

definir(
  EstadoEntregaExterna,
  {
    NO_APLICA: 'No corresponde',
    ENVIADA: 'Enviada',
    FALLIDA: 'No se pudo enviar',
  },
  {
    NO_APLICA: Tono.NEUTRO,
    ENVIADA: Tono.POSITIVO,
    FALLIDA: Tono.NEGATIVO,
  }
);

definir(Rol, {
  COLABORADORA: 'Persona que colabora',
  COLECTIVO: 'Colectivo',
  ADMIN: 'Administración',
});

// Para el Select de orden de un listado
definir(ORDENES, {
  recientes: 'Más recientes',
  antiguos: 'Más antiguos',
});

definir(ORDENES_DE_PROYECTOS, {
  recientes: 'Más recientes',
  antiguos: 'Más antiguos',
  titulo: 'Título (A a Z)',
  avance: 'Mayor avance',
  cierre: 'Cierre más próximo',
});

const definicionDe = (enumeracion) => {
  const definicion = definiciones.get(enumeracion);
  // Pasar algo que no es un enum de este módulo es un error de programación, no un dato de la API
  if (!definicion) throw new TypeError('rotulo, opciones y tono esperan un enum de lib/enums.js');
  return definicion;
};

// Rótulo en español de un valor. Un valor ausente o desconocido no rompe nada ni se muestra crudo
export const rotulo = (enumeracion, valor) => {
  const { rotulos } = definicionDe(enumeracion);
  return Object.hasOwn(rotulos, valor) ? rotulos[valor] : ROTULO_DESCONOCIDO;
};

// Opciones para un Select: [{ valor, rotulo }] en el orden de lectura
export const opciones = (enumeracion) => definicionDe(enumeracion).opciones;

// Tono del StatusPill. Los enums que no se muestran como estado (y los valores desconocidos) son neutros
export const tono = (enumeracion, valor) => {
  const { tonos } = definicionDe(enumeracion);
  return Object.hasOwn(tonos, valor) ? tonos[valor] : Tono.NEUTRO;
};

// Rótulo de una colaboración tal como la ve el colectivo dueño del proyecto (decisión 38 de Nico, 14/11).
// Para el colectivo, una CANCELADA sin cierre es una postulación que la persona retiró («Retirada») y una
// FINALIZADA es alguien que salió del equipo («Dada de baja»). Si la cancelación vino del cierre del proyecto
// (`bajaPor` CIERRE_DEL_PROYECTO), se dice eso; y una FINALIZADA por el cierre es alguien que estuvo en el equipo
// hasta el final («Finalizó con el proyecto»), no una baja. El resto de los estados lleva el rótulo de EstadoColaboracion.
// Ninguna pantalla del colectivo arma estos textos a mano: PostulanteCard usa esta función.
//
//   rotuloDeColaboracion('CANCELADA', 'CIERRE_DEL_PROYECTO');   // 'Cerrada al finalizar el proyecto'
//   tonoDeColaboracion('CANCELADA', 'CIERRE_DEL_PROYECTO');     // 'informativo'
const ROTULOS_PARA_EL_COLECTIVO = Object.freeze({
  CANCELADA: 'Retirada',
  FINALIZADA: 'Dada de baja',
});

export const ROTULO_CERRADA_CON_EL_PROYECTO = 'Cerrada al finalizar el proyecto';
export const ROTULO_FINALIZO_CON_EL_PROYECTO = 'Finalizó con el proyecto';

const cerradaConElProyecto = (estado, bajaPor) =>
  estado === EstadoColaboracion.CANCELADA && bajaPor === OrigenBaja.CIERRE_DEL_PROYECTO;

const finalizoConElProyecto = (estado, bajaPor) =>
  estado === EstadoColaboracion.FINALIZADA && bajaPor === OrigenBaja.CIERRE_DEL_PROYECTO;

export const rotuloDeColaboracion = (estado, bajaPor) => {
  if (cerradaConElProyecto(estado, bajaPor)) return ROTULO_CERRADA_CON_EL_PROYECTO;
  if (finalizoConElProyecto(estado, bajaPor)) return ROTULO_FINALIZO_CON_EL_PROYECTO;
  if (Object.hasOwn(ROTULOS_PARA_EL_COLECTIVO, estado)) return ROTULOS_PARA_EL_COLECTIVO[estado];
  return rotulo(EstadoColaboracion, estado);
};

// Tono del rótulo anterior. El cierre del proyecto no es un rechazo ni una retirada: informa, como una
// finalizada. El resto, el tono de EstadoColaboracion (una retirada sigue en neutro).
export const tonoDeColaboracion = (estado, bajaPor) =>
  cerradaConElProyecto(estado, bajaPor) || finalizoConElProyecto(estado, bajaPor)
    ? Tono.INFORMATIVO
    : tono(EstadoColaboracion, estado);
