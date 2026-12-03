// Frases de error (N-113): qué pasó y qué hacer, en voz neutra y sin jerga, sin números de estado ni
// códigos crudos (lineamientos 4 y 5.2). Está separado de formato.js porque depende del contrato de errores
// del backend; formato.js solo formatea.
//
//   fraseDeCodigo(error.codigo)                  // frase del código; uno desconocido o ausente, la inesperada
//   fraseDeEstado(401)                           // frase del estado HTTP cuando la API no mandó código (401, 403, 404, 409)
//   fraseDeError({ codigo, status })             // el código manda; si no, el estado; si no, la inesperada
//   FRASES.RED, FRASES.CORTE_AL_ENVIAR, …        // las que no vienen de la API
//
// Ninguna frase promete algo que la API no hace (no «se guardó», no «te avisamos»). Los textos que dicen
// «volvé a intentar» no reintentan solos: es la pantalla la que ofrece el botón.
//
// X-03: los 32 códigos salen de `Codigo` en src/errors/codigos.js del backend, en origin/main (39b0251). Si el
// backend suma o quita uno hay que revisar esta lista; el test de este módulo compara contra una copia con la
// cita del archivo.

// X-03: src/errors/codigos.js del backend (origin/main 39b0251)
export const CodigoDeError = Object.freeze({
  // 400
  DATOS_INVALIDOS: 'DATOS_INVALIDOS',
  JSON_INVALIDO: 'JSON_INVALIDO',
  PEDIDO_INVALIDO: 'PEDIDO_INVALIDO',
  // 401
  NO_AUTENTICADO: 'NO_AUTENTICADO',
  CREDENCIALES_INVALIDAS: 'CREDENCIALES_INVALIDAS',
  // 403
  SIN_PERMISO: 'SIN_PERMISO',
  // 404
  NO_ENCONTRADO: 'NO_ENCONTRADO',
  // 405
  METODO_NO_PERMITIDO: 'METODO_NO_PERMITIDO',
  // 409
  PROYECTO_FINALIZADO: 'PROYECTO_FINALIZADO',
  BUSQUEDA_CERRADA: 'BUSQUEDA_CERRADA',
  CUPO_COMPLETO: 'CUPO_COMPLETO',
  CUPO_MENOR_QUE_ACEPTADAS: 'CUPO_MENOR_QUE_ACEPTADAS',
  PERFIL_CON_COLABORACIONES: 'PERFIL_CON_COLABORACIONES',
  EMAIL_EN_USO: 'EMAIL_EN_USO',
  HABILIDAD_DUPLICADA: 'HABILIDAD_DUPLICADA',
  ESTADO_COLABORACION_INVALIDO: 'ESTADO_COLABORACION_INVALIDO',
  COLABORACION_MODIFICADA: 'COLABORACION_MODIFICADA',
  PROYECTO_MODIFICADO: 'PROYECTO_MODIFICADO',
  POSTULACION_EN_CURSO: 'POSTULACION_EN_CURSO',
  POSTULACION_RECHAZADA: 'POSTULACION_RECHAZADA',
  POSTULACION_DADA_DE_BAJA: 'POSTULACION_DADA_DE_BAJA',
  // 422
  HABILIDAD_INCOMPATIBLE: 'HABILIDAD_INCOMPATIBLE',
  REFERENCIA_INEXISTENTE: 'REFERENCIA_INEXISTENTE',
  FECHA_DE_CIERRE_VENCIDA: 'FECHA_DE_CIERRE_VENCIDA',
  MENSAJERIA_NO_ACEPTADA: 'MENSAJERIA_NO_ACEPTADA',
  MEDIO_PREFERIDO_NO_REGISTRADO: 'MEDIO_PREFERIDO_NO_REGISTRADO',
  SIN_MEDIOS_DE_CONTACTO: 'SIN_MEDIOS_DE_CONTACTO',
  SIN_IDENTIFICACION: 'SIN_IDENTIFICACION',
  CONSENTIMIENTO_INCONSISTENTE: 'CONSENTIMIENTO_INCONSISTENTE',
  // 5xx
  SERVICIO_EXTERNO: 'SERVICIO_EXTERNO',
  SNAPSHOT_NO_DISPONIBLE: 'SNAPSHOT_NO_DISPONIBLE',
  ERROR_INTERNO: 'ERROR_INTERNO',
});

// Frases que no dependen de un código de la API: red caída, estados HTTP sin código y el corte al enviar
export const FRASES = Object.freeze({
  INESPERADO:
    'Algo salió mal de nuestro lado y no pudimos completar lo que pediste. Volvé a intentar en unos minutos.',
  RED: 'No pudimos conectarnos. Revisá tu conexión a internet y volvé a intentar.',
  SESION_VENCIDA: 'Tu sesión venció. Iniciá sesión de nuevo para seguir.',
  SIN_PERMISO: 'Tu cuenta no tiene permiso para ver esto ni para hacer este cambio.',
  NO_ENCONTRADO:
    'No encontramos lo que buscabas. Puede que ya no exista o que el enlace esté incompleto. Revisá el enlace o volvé al inicio.',
  // Un 409 sin `codigo` (el fallback de fraseDeEstado: el backend de origin/main 39b0251 siempre manda código, así
  // que solo llega por una respuesta que no es de la API). No promete que la pantalla ya recargó: unas fichas
  // recargan solas y otras ofrecen «Volver a cargar». Las fichas la citan por este nombre
  CONFLICTO_SIN_CODIGO:
    'Alguien cambió esto mientras lo tenías abierto. Revisá cómo quedó antes de seguir.',
  // Lineamientos 4: no se afirma que se guardó ni que no, y se dice cómo comprobarlo
  CORTE_AL_ENVIAR:
    'Se cortó la conexión mientras enviábamos tus datos y no sabemos si se guardó. Actualizá la página y revisá si el cambio ya está antes de volver a intentar.',
});

// Una frase por código. Orden y agrupación, los del backend
export const FRASES_POR_CODIGO = Object.freeze({
  // 400
  [CodigoDeError.DATOS_INVALIDOS]:
    'Hay datos que no son válidos. Revisá los campos marcados y volvé a intentar.',
  [CodigoDeError.JSON_INVALIDO]:
    'No pudimos leer lo que se envió. Recargá la página y volvé a intentar.',
  [CodigoDeError.PEDIDO_INVALIDO]:
    'No pudimos procesar el pedido. Recargá la página y volvé a intentar.',
  // 401
  [CodigoDeError.NO_AUTENTICADO]: 'Necesitás iniciar sesión para continuar.',
  [CodigoDeError.CREDENCIALES_INVALIDAS]:
    'El email o la contraseña no coinciden. Revisá los datos y volvé a intentar.',
  // 403
  [CodigoDeError.SIN_PERMISO]: FRASES.SIN_PERMISO,
  // 404
  [CodigoDeError.NO_ENCONTRADO]: FRASES.NO_ENCONTRADO,
  // 405
  [CodigoDeError.METODO_NO_PERMITIDO]:
    'Esta acción no está disponible. Recargá la página y volvé a intentar.',
  // 409
  [CodigoDeError.PROYECTO_FINALIZADO]:
    'Este proyecto ya finalizó, así que no se puede hacer este cambio. Podés explorar otros proyectos.',
  [CodigoDeError.BUSQUEDA_CERRADA]:
    'Este proyecto no está recibiendo postulaciones por ahora. Podés explorar otros proyectos.',
  [CodigoDeError.CUPO_COMPLETO]:
    'Este perfil ya tiene todos sus lugares ocupados, así que no se puede aceptar otra postulación. Podés ampliar el cupo del perfil o rechazar la postulación.',
  [CodigoDeError.CUPO_MENOR_QUE_ACEPTADAS]:
    'El cupo no puede ser menor que la cantidad de personas ya aceptadas en este perfil. Indicá un número igual o mayor.',
  [CodigoDeError.PERFIL_CON_COLABORACIONES]:
    'No se puede quitar este perfil porque ya tiene colaboraciones registradas. Podés editarlo en lugar de quitarlo.',
  [CodigoDeError.EMAIL_EN_USO]:
    'Ya existe una cuenta con ese email. Iniciá sesión o usá otro email.',
  [CodigoDeError.HABILIDAD_DUPLICADA]: 'Esa habilidad ya está cargada. Elegí otra.',
  [CodigoDeError.ESTADO_COLABORACION_INVALIDO]:
    'La postulación ya cambió de estado y no se puede hacer este cambio. Actualizá la página para ver cómo quedó.',
  [CodigoDeError.COLABORACION_MODIFICADA]:
    'Las postulaciones cambiaron mientras se procesaba el pedido. Actualizá la página, revisá cómo quedaron y volvé a intentar.',
  [CodigoDeError.PROYECTO_MODIFICADO]:
    'El proyecto cambió mientras se procesaba el pedido. Actualizá la página, revisá cómo quedó y volvé a intentar.',
  [CodigoDeError.POSTULACION_EN_CURSO]:
    'Ya tenés una postulación en curso para este perfil. Esperá la respuesta del colectivo.',
  [CodigoDeError.POSTULACION_RECHAZADA]:
    'Tu postulación a este proyecto fue rechazada y no se puede volver a postular. Podés explorar otros proyectos.',
  [CodigoDeError.POSTULACION_DADA_DE_BAJA]:
    'Tu participación en este proyecto terminó con una baja y no se puede volver a postular. Podés explorar otros proyectos.',
  // 422
  [CodigoDeError.HABILIDAD_INCOMPATIBLE]:
    'Ninguna de las habilidades de tu cuenta coincide con las que pide este perfil. Sumá alguna de ellas a tu cuenta para poder postularte.',
  [CodigoDeError.REFERENCIA_INEXISTENTE]:
    'Algo de lo que elegiste ya no existe, por ejemplo un proyecto o un perfil. Actualizá la página y volvé a intentar.',
  [CodigoDeError.FECHA_DE_CIERRE_VENCIDA]:
    'La fecha de cierre de la convocatoria ya pasó. Elegí una fecha futura o dejala sin fecha.',
  [CodigoDeError.MENSAJERIA_NO_ACEPTADA]:
    'Esta persona no aceptó recibir mensajes internos, así que no se le puede escribir desde acá.',
  [CodigoDeError.MEDIO_PREFERIDO_NO_REGISTRADO]:
    'El medio de contacto preferido tiene que ser uno de los que cargaste. Agregalo o elegí otro.',
  [CodigoDeError.SIN_MEDIOS_DE_CONTACTO]:
    'Para recibir avisos por fuera de la plataforma, primero cargá al menos un medio de contacto.',
  [CodigoDeError.SIN_IDENTIFICACION]:
    'Cargá un alias o tu nombre y apellido. Hace falta al menos uno de los dos.',
  [CodigoDeError.CONSENTIMIENTO_INCONSISTENTE]:
    'Para recibir avisos por fuera de la plataforma, también tenés que aceptar los mensajes dentro de ella.',
  // 5xx
  [CodigoDeError.SERVICIO_EXTERNO]:
    'Un servicio externo no respondió. Esperá un momento y volvé a intentar.',
  [CodigoDeError.SNAPSHOT_NO_DISPONIBLE]:
    'Los datos de ubicación no están disponibles por ahora. Volvé a intentar más tarde.',
  [CodigoDeError.ERROR_INTERNO]: FRASES.INESPERADO,
});

// Frase de un código de la API. Uno desconocido, ausente o que no es un texto (por ejemplo un nombre
// heredado como «constructor») da la frase de error inesperado: nunca el código crudo
const esCodigoConocido = (codigo) =>
  typeof codigo === 'string' && Object.hasOwn(FRASES_POR_CODIGO, codigo);

export const fraseDeCodigo = (codigo) =>
  esCodigoConocido(codigo) ? FRASES_POR_CODIGO[codigo] : FRASES.INESPERADO;

// Frase de un estado HTTP cuando la respuesta no trae código. Solo distingue lo que la persona puede resolver
export const fraseDeEstado = (estado) => {
  switch (Number(estado)) {
    case 401:
      return FRASES.SESION_VENCIDA;
    case 403:
      return FRASES.SIN_PERMISO;
    case 404:
      return FRASES.NO_ENCONTRADO;
    case 409:
      return FRASES.CONFLICTO_SIN_CODIGO;
    default:
      return FRASES.INESPERADO;
  }
};

// Para un error ya interpretado: { codigo, status }. Manda el código si lo conocemos; si no, el estado
export const fraseDeError = ({ codigo, status } = {}) =>
  esCodigoConocido(codigo) ? FRASES_POR_CODIGO[codigo] : fraseDeEstado(status);
