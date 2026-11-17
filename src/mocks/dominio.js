/**
 * Valores del dominio del backend, copiados tal cual (origin/main 39b0251, src/domain/). Los fixtures y los
 * handlers los usan para no escribir ningún valor a mano. El módulo de enums con rótulos en español del front
 * (N-112) es otro: este es solo para los mocks y no se muestra al público.
 */

export const Rol = Object.freeze({
  COLECTIVO: 'COLECTIVO',
  COLABORADORA: 'COLABORADORA',
  ADMIN: 'ADMIN',
});

export const EstadoProyecto = Object.freeze({
  FINALIZADO: 'FINALIZADO',
  ACTIVO: 'ACTIVO',
  PAUSADO: 'PAUSADO',
  CANCELADO: 'CANCELADO',
});

export const EstadoColaboracion = Object.freeze({
  PENDIENTE: 'PENDIENTE',
  ACEPTADA: 'ACEPTADA',
  RECHAZADA: 'RECHAZADA',
  FINALIZADA: 'FINALIZADA',
  CANCELADA: 'CANCELADA',
});

/** Estados de una participación: la persona ocupa (ACEPTADA) o ocupó (FINALIZADA) el perfil. */
export const ESTADOS_DE_PARTICIPACION = Object.freeze([
  EstadoColaboracion.ACEPTADA,
  EstadoColaboracion.FINALIZADA,
]);

/**
 * Orden de los listados paginados (`?orden=`), como `ORDENES` de src/schemas/comunes.schema.js del backend:
 * `recientes` (por defecto) es lo último dado de alta primero y `antiguos`, el orden de alta.
 */
export const ORDENES = Object.freeze({
  RECIENTES: 'recientes',
  ANTIGUOS: 'antiguos',
});

/**
 * Los proyectos admiten además `titulo`, `avance` y `cierre` (`ORDENES` de src/schemas/proyecto.schema.js del
 * backend, `feat/orden-de-proyectos`).
 */
export const ORDENES_DE_PROYECTOS = Object.freeze({
  ...ORDENES,
  TITULO: 'titulo',
  AVANCE: 'avance',
  CIERRE: 'cierre',
});

export const OrigenBaja = Object.freeze({
  COLECTIVO: 'COLECTIVO',
  COLABORADORA: 'COLABORADORA',
  CIERRE_DEL_PROYECTO: 'CIERRE_DEL_PROYECTO',
});

export const Modalidad = Object.freeze({
  GRATUITA: 'GRATUITA',
  CON_INCENTIVO: 'CON_INCENTIVO',
  CONTRATACION_EVENTUAL: 'CONTRATACION_EVENTUAL',
});

export const UnidadCompromiso = Object.freeze({
  HORAS_TOTALES: 'HORAS_TOTALES',
  HORAS_SEMANALES: 'HORAS_SEMANALES',
  HORAS_MENSUALES: 'HORAS_MENSUALES',
});

export const TipoColectivo = Object.freeze({
  FUNDACION: 'FUNDACION',
  ASOCIACION_BARRIAL: 'ASOCIACION_BARRIAL',
  ONG: 'ONG',
  ASAMBLEA: 'ASAMBLEA',
});

export const TipoMedioDeContacto = Object.freeze({
  EMAIL: 'EMAIL',
  WHATSAPP: 'WHATSAPP',
  SMS: 'SMS',
});

export const TipoPronombre = Object.freeze({
  EL: 'EL',
  ELLA: 'ELLA',
  ELLE: 'ELLE',
  OTRO: 'OTRO',
});

export const EstadoDeEnvio = Object.freeze({
  ENVIADO: 'ENVIADO',
  FALLIDO: 'FALLIDO',
});

export const EstadoEntregaExterna = Object.freeze({
  NO_APLICA: 'NO_APLICA',
  ENVIADA: 'ENVIADA',
  FALLIDA: 'FALLIDA',
});

/**
 * Códigos estables de error y su estado HTTP (X-03 del backlog, sección 3): son los 32 de `Codigo` en
 * src/errors/codigos.js del backend, en origin/main (39b0251). El estado de cada uno coincide con el de la clase
 * de error que lo lanza. El `message` por defecto de acá es una frase propia, no el texto de esa clase: el
 * backend lo arma con datos del pedido (ids, códigos de habilidad), así que solo se parece. El front no lo
 * muestra (muestra las frases de src/lib/errores.js, por código), y un handler que quiera el texto exacto del
 * backend lo pasa a `fallar()`.
 */
export const ERRORES = Object.freeze({
  // 400
  DATOS_INVALIDOS: { status: 400, message: 'Los datos enviados no son válidos' },
  JSON_INVALIDO: { status: 400, message: 'El cuerpo del pedido no es un JSON válido' },
  PEDIDO_INVALIDO: { status: 400, message: 'El pedido no es válido' },
  // 401
  NO_AUTENTICADO: { status: 401, message: 'Hace falta iniciar sesión' },
  CREDENCIALES_INVALIDAS: { status: 401, message: 'Email o contraseña incorrectos' },
  // 403
  SIN_PERMISO: { status: 403, message: 'No tenés permiso para hacer esto' },
  // 404
  NO_ENCONTRADO: { status: 404, message: 'No existe el recurso pedido' },
  // 405
  METODO_NO_PERMITIDO: { status: 405, message: 'El método no está permitido en esta ruta' },
  // 409
  PROYECTO_FINALIZADO: { status: 409, message: 'El proyecto ya está finalizado' },
  BUSQUEDA_CERRADA: { status: 409, message: 'El proyecto no está recibiendo postulaciones' },
  CUPO_COMPLETO: { status: 409, message: 'El perfil ya completó su cupo de colaboradoras' },
  CUPO_MENOR_QUE_ACEPTADAS: {
    status: 409,
    message: 'El cupo no puede ser menor que las colaboraciones ya aceptadas',
  },
  PERFIL_CON_COLABORACIONES: {
    status: 409,
    message: 'No se puede quitar el perfil porque tiene colaboraciones registradas',
  },
  EMAIL_EN_USO: { status: 409, message: 'Ya existe una cuenta con ese email' },
  HABILIDAD_DUPLICADA: {
    status: 409,
    message: 'Ya existe una habilidad con ese título o código',
  },
  ESTADO_COLABORACION_INVALIDO: {
    status: 409,
    message: 'La colaboración no está en un estado que admita ese cambio',
  },
  COLABORACION_MODIFICADA: {
    status: 409,
    message: 'Las colaboraciones cambiaron mientras se procesaba el pedido',
  },
  // Otro pedido guardó el proyecto mientras este lo leía (`ProyectoModificadoError`): en los perfiles, los logros
  // y el cierre del proyecto. Antes de X-03 salía sin código
  PROYECTO_MODIFICADO: {
    status: 409,
    message: 'El proyecto cambió mientras se procesaba el pedido: volvé a cargarlo y reintentá',
  },
  POSTULACION_EN_CURSO: {
    status: 409,
    message: 'Ya tenés una postulación en curso para ese perfil',
  },
  POSTULACION_RECHAZADA: { status: 409, message: 'Tu postulación a este proyecto fue rechazada' },
  POSTULACION_DADA_DE_BAJA: {
    status: 409,
    message: 'Fuiste dada de baja de este proyecto y no podés volver a postularte',
  },
  // 422
  HABILIDAD_INCOMPATIBLE: {
    status: 422,
    message: 'La colaboradora no cuenta con ninguna de las habilidades requeridas por el perfil',
  },
  REFERENCIA_INEXISTENTE: { status: 422, message: 'El pedido referencia algo que no existe' },
  FECHA_DE_CIERRE_VENCIDA: {
    status: 422,
    message: 'La fecha de cierre de la convocatoria ya pasó',
  },
  MENSAJERIA_NO_ACEPTADA: {
    status: 422,
    message: 'La colaboradora no aceptó recibir mensajes internos',
  },
  MEDIO_PREFERIDO_NO_REGISTRADO: {
    status: 422,
    message: 'La colaboradora no tiene registrado un medio de contacto de ese tipo',
  },
  SIN_MEDIOS_DE_CONTACTO: {
    status: 422,
    message: 'Aceptó notificaciones externas pero no tiene medios de contacto registrados',
  },
  SIN_IDENTIFICACION: {
    status: 422,
    message: 'La colaboradora tiene que tener un nickname o un nombre y apellido',
  },
  CONSENTIMIENTO_INCONSISTENTE: {
    status: 422,
    message: 'Para aceptar notificaciones externas hay que aceptar mensajes internos',
  },
  // 5xx
  SERVICIO_EXTERNO: { status: 502, message: 'Falló un servicio externo' },
  SNAPSHOT_NO_DISPONIBLE: {
    status: 503,
    message: 'Los datos de provincias todavía no están disponibles',
  },
  ERROR_INTERNO: { status: 500, message: 'Ocurrió un error interno en el servidor' },
});
