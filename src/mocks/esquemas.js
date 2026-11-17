import { z } from 'zod';
import {
  EstadoColaboracion,
  EstadoProyecto,
  Modalidad,
  ORDENES,
  ORDENES_DE_PROYECTOS,
  Rol,
  TipoColectivo,
  TipoMedioDeContacto,
  TipoPronombre,
  UnidadCompromiso,
} from './dominio.js';

/**
 * Validación de los pedidos, con las mismas reglas que src/schemas/ del backend (origin/main 39b0251) para que
 * un formulario reciba el mismo 400 que recibiría con la API real. Los mensajes que el backend personaliza
 * (`textoRequerido`, `idRequerido`, `enumDe`, `numeroEnQuery`... de comunes.schema.js) se copian acá; el resto
 * sale en español de la locale de zod, como en el backend (ver validar() en respuestas.js).
 */

// Como `enumDe` del backend: un campo ausente es «Es obligatorio» y uno que no es de la lista dice cuáles valen
const enumDe = (constantes) => {
  const valores = Object.values(constantes);
  return z.enum(valores, {
    error: (issue) =>
      issue.input === undefined ? 'Es obligatorio' : `Debe ser uno de: ${valores.join(', ')}`,
  });
};
// Como `textoRequerido` del backend
const texto = () =>
  z
    .string({
      error: (issue) => (issue.input === undefined ? 'Es obligatorio' : 'Debe ser un texto'),
    })
    .trim()
    .min(1, 'No puede estar vacío');
// Como `idRequerido` del backend
const id = () =>
  z.uuid({
    error: (issue) => {
      if (issue.input === undefined) return 'Es obligatorio';
      return issue.code === 'invalid_type' ? 'Debe ser un texto' : 'Debe ser un id válido';
    },
  });
// Como `listaDeIds` del backend: sin ids repetidos
const listaDeIds = () =>
  z
    .array(id(), { error: 'Debe ser una lista' })
    .refine((ids) => new Set(ids).size === ids.length, 'No puede tener ids repetidos');
const fecha = () =>
  z.iso.datetime({
    offset: true,
    error: 'Debe ser una fecha ISO 8601, por ejemplo 2026-10-01T12:00:00Z',
  });
const algunCampo = (datos) => Object.keys(datos).length > 0;
const MENSAJE_ALGUN_CAMPO = { message: 'Se debe indicar al menos un campo' };

// --- Query ---

// Como `numeroEnQuery` del backend
const entero = () =>
  z.coerce
    .number({ error: 'Debe ser un número' })
    .int('Debe ser un número entero')
    .min(1, 'Debe ser 1 o más');

/** ?pagina=2&limite=10 (por defecto la primera página de 10; el máximo es 50). */
const paginacion = {
  pagina: entero().default(1),
  limite: entero().max(50, 'No puede ser más de 50').default(10),
};

/**
 * ?orden=recientes|antiguos: por defecto `recientes`, lo último dado de alta primero (`ordenQuery` del backend).
 * Lo llevan todos los listados paginados.
 */
const orden = { orden: enumDe(ORDENES).default(ORDENES.RECIENTES) };

/** Los proyectos admiten además `titulo`, `avance` y `cierre` (ver ORDENES_DE_PROYECTOS). */
const ordenDeProyectos = {
  orden: enumDe(ORDENES_DE_PROYECTOS).default(ORDENES.RECIENTES),
};

// Como `textoDeBusqueda` del backend
const busqueda = () =>
  z
    .string({ error: 'Debe ser un texto' })
    .trim()
    .min(1, 'No puede estar vacío')
    .max(100, 'Debe tener como máximo 100 caracteres');

// Los ids de Geo (`geoId` del backend): cualquier cadena de dígitos. En ?provincia= una provincia que no existe
// no es un error: no tiene colectivos propios y quedan los de alcance nacional
const geoId = (mensaje = 'Debe ser un id de localidad válido') =>
  z.string({ error: 'Debe ser un texto' }).regex(/^\d+$/, mensaje);

// ?habilidades=["codigo_uno","codigo_dos"]
const codigosEnQuery = () =>
  z
    .string({ error: 'Debe ser una lista JSON, por ejemplo ["desarrollo_web_react"]' })
    .transform((valor, ctx) => {
      try {
        return JSON.parse(valor);
      } catch {
        ctx.addIssue({
          code: 'custom',
          message: 'Debe ser una lista JSON, por ejemplo ["desarrollo_web_react"]',
        });
        return z.NEVER;
      }
    })
    .pipe(z.array(texto(), { error: 'Debe ser una lista' }).min(1, 'Debe indicar al menos uno'));

const verdaderoOFalso = () =>
  z
    .enum(['true', 'false'], { error: 'Debe ser true o false' })
    .transform((valor) => valor === 'true');

/** GET /colectivos: texto en el nombre, paginado. */
export const consultaColectivos = z.strictObject({
  q: busqueda().optional(),
  ...paginacion,
  ...orden,
});

/** GET /proyectos y GET /colectivos/:id/proyectos. */
export const consultaProyectos = z.strictObject({
  q: busqueda().optional(),
  habilidades: codigosEnQuery().optional(),
  estado: enumDe(EstadoProyecto).optional(),
  aceptaPostulaciones: verdaderoOFalso().optional(),
  provincia: geoId('Debe ser un id de provincia válido').optional(),
  ...paginacion,
  ...ordenDeProyectos,
});

/** GET /colaboradoras. `aceptaMensajes` filtra por `aceptaMensajesInternos` (buscarColaboradorasQuerySchema). */
export const consultaColaboradoras = z.strictObject({
  q: busqueda().optional(),
  habilidades: codigosEnQuery().optional(),
  aceptaMensajes: verdaderoOFalso().optional(),
  ...paginacion,
  ...orden,
});

/** GET /proyectos/:id/postulaciones y GET /colaboradoras/:id/postulaciones: solo paginación y orden. */
export const consultaPostulaciones = z.strictObject({ ...paginacion, ...orden });

/** GET /colaboradoras/:id/mensajes: ?leido=true|false más paginación y orden. */
export const consultaMensajes = z.strictObject({
  leido: verdaderoOFalso().optional(),
  ...paginacion,
  ...orden,
});

/**
 * GET /colaboradoras/:id/mensajes/no-leidos (X-11): no admite ningún parámetro, ni siquiera ?leido= (400), como
 * `contarNoLeidosQuerySchema` del backend.
 */
export const consultaNoLeidos = z.strictObject({});

// --- Parámetros de la URL ---

/** :id de GET /provincias/:id/localidades: el código de 2 dígitos de Geo (`provinciaParamsSchema` del backend). */
export const paramsDeProvincia = z.object({
  id: z.string().regex(/^\d{2}$/, 'Debe ser un id de provincia de 2 dígitos'),
});

// --- Auth ---

const email = () =>
  z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email({ error: 'Debe ser un email válido' }));
const claveNueva = () =>
  z
    .string()
    .min(8, 'Debe tener al menos 8 caracteres')
    .max(128, 'No puede tener más de 128 caracteres');

const medioDeContacto = z.strictObject({ tipo: enumDe(TipoMedioDeContacto), valor: texto() });
const pronombre = z.strictObject({
  pronombre: enumDe(TipoPronombre),
  otroPronombre: texto().optional(),
});

export const crearColaboradora = z.strictObject({
  nombre: texto().optional(),
  apellido: texto().optional(),
  nickname: texto().optional(),
  cuentaGithub: texto().optional(),
  cuentaGitlab: texto().optional(),
  presentacion: texto().optional(),
  mediosDeContacto: z.array(medioDeContacto).default([]),
  aceptaMensajesInternos: z.boolean().default(false),
  aceptaNotificacionesExternas: z.boolean().default(false),
  medioPreferido: enumDe(TipoMedioDeContacto).optional(),
  pronombres: z.array(pronombre).default([]),
  habilidadIds: listaDeIds().default([]),
});

export const crearColectivo = z.strictObject({
  nombre: texto(),
  descripcion: texto(),
  localidadId: geoId().optional(),
  tipoColectivo: enumDe(TipoColectivo),
});

export const registro = z.discriminatedUnion('tipo', [
  z.strictObject({
    tipo: z.literal(Rol.COLABORADORA),
    email: email(),
    password: claveNueva(),
    colaboradora: crearColaboradora,
  }),
  z.strictObject({
    tipo: z.literal(Rol.COLECTIVO),
    email: email(),
    password: claveNueva(),
    colectivo: crearColectivo,
  }),
]);

export const emailDisponible = z.strictObject({ email: email() });

export const login = z.strictObject({
  email: email(),
  password: z.string().min(1, 'No puede estar vacío'),
});

// --- Colaboradoras y colectivos ---

const textoBorrable = () => texto().nullable().optional();

export const actualizarColaboradora = z
  .strictObject({
    nombre: textoBorrable(),
    apellido: textoBorrable(),
    nickname: textoBorrable(),
    cuentaGithub: textoBorrable(),
    cuentaGitlab: textoBorrable(),
    presentacion: textoBorrable(),
    mediosDeContacto: z.array(medioDeContacto).optional(),
    pronombres: z.array(pronombre).optional(),
    habilidadIds: listaDeIds().optional(),
    aceptaMensajesInternos: z.boolean().optional(),
    aceptaNotificacionesExternas: z.boolean().optional(),
    medioPreferido: enumDe(TipoMedioDeContacto).nullable().optional(),
  })
  .refine(algunCampo, MENSAJE_ALGUN_CAMPO);

export const actualizarColectivo = z
  .strictObject({
    nombre: texto().optional(),
    descripcion: texto().optional(),
    localidadId: geoId().nullable().optional(),
    tipoColectivo: enumDe(TipoColectivo).optional(),
  })
  .refine(algunCampo, MENSAJE_ALGUN_CAMPO);

// Como `tituloDeHabilidad` del backend (src/schemas/habilidad.schema.js): obligatorio y hasta 100 caracteres
const tituloDeHabilidad = () => texto().max(100, 'Debe tener como máximo 100 caracteres');
export const crearHabilidad = z.strictObject({ titulo: tituloDeHabilidad(), descripcion: texto() });
// PATCH /habilidades/:id (`actualizarHabilidadSchema`): solo el título; el código queda el de alta
export const actualizarHabilidad = z.strictObject({ titulo: tituloDeHabilidad() });

// --- Proyectos, perfiles y logros ---

const compromiso = z.strictObject({
  unidad: enumDe(UnidadCompromiso),
  cantidad: z.number().positive('Debe ser mayor a 0'),
});
const modalidades = () => z.array(enumDe(Modalidad)).min(1, 'Debe indicar al menos una');
const cupo = () => z.number().int('Debe ser un número entero').min(1, 'Debe ser 1 o más');

export const crearPerfil = z.strictObject({
  descripcion: texto(),
  compromiso,
  modalidades: modalidades(),
  habilidadesRequeridasIds: listaDeIds().min(1, 'Debe indicar al menos una'),
  habilidadesOpcionalesIds: listaDeIds().default([]),
  cupo: cupo().optional(),
  busquedaAbierta: z.boolean().default(true),
  busquedaHasta: fecha().optional(),
});

export const actualizarPerfil = z
  .strictObject({
    descripcion: texto().optional(),
    compromiso: compromiso.optional(),
    modalidades: modalidades().optional(),
    habilidadesRequeridasIds: listaDeIds().min(1, 'Debe indicar al menos una').optional(),
    habilidadesOpcionalesIds: listaDeIds().optional(),
    cupo: cupo().nullable().optional(),
    busquedaAbierta: z.boolean().optional(),
    busquedaHasta: fecha().nullable().optional(),
  })
  .refine(algunCampo, MENSAJE_ALGUN_CAMPO);

export const crearProyecto = z.strictObject({
  titulo: texto(),
  descripcion: texto(),
  perfiles: z.array(crearPerfil).min(1, 'Debe indicar al menos uno'),
  enlaceSistema: z.url('Debe ser una URL válida').optional(),
  enlaceCodigoFuente: z.url('Debe ser una URL válida').optional(),
});

export const actualizarProyecto = z
  .strictObject({
    titulo: texto().optional(),
    descripcion: texto().optional(),
    enlaceSistema: z.url('Debe ser una URL válida').nullable().optional(),
    enlaceCodigoFuente: z.url('Debe ser una URL válida').nullable().optional(),
    estado: z.literal(EstadoProyecto.FINALIZADO).optional(),
  })
  .refine(algunCampo, MENSAJE_ALGUN_CAMPO);

const porcentaje = () =>
  z.number().min(0, 'No puede ser menor a 0').max(100, 'No puede ser mayor a 100');

export const crearLogro = z.strictObject({
  descripcion: texto(),
  porcentajeConcrecion: porcentaje(),
  fecha: fecha().optional(),
});

export const actualizarLogro = z
  .strictObject({
    descripcion: texto().optional(),
    porcentajeConcrecion: porcentaje().optional(),
    fecha: fecha().optional(),
  })
  .refine(algunCampo, MENSAJE_ALGUN_CAMPO);

// --- Postulaciones y mensajes ---

/** D5: la postulación anónima es opcional (checkbox), igual que el backend (origin/main 39b0251). */
export const postularse = z.strictObject({ perfilId: id(), anonima: z.boolean().default(false) });

const cambioDeEstado = (...estados) =>
  z
    .strictObject({
      estado: z.enum(estados),
      motivo: texto().optional(),
    })
    .refine(
      (cambio) => cambio.motivo === undefined || cambio.estado === EstadoColaboracion.FINALIZADA,
      {
        path: ['motivo'],
        error: 'Solo se puede indicar al pasar a FINALIZADA',
      }
    );

/** Lo que el colectivo puede pedir sobre una postulación de su proyecto. */
export const resolverDelColectivo = cambioDeEstado(
  EstadoColaboracion.ACEPTADA,
  EstadoColaboracion.RECHAZADA,
  EstadoColaboracion.FINALIZADA
);

/** Lo que la colaboradora puede pedir sobre una postulación propia. */
export const resolverPropia = cambioDeEstado(
  EstadoColaboracion.CANCELADA,
  EstadoColaboracion.FINALIZADA
);

export const enviarMensaje = z.strictObject({
  proyectoId: id(),
  perfilId: id().optional(),
  contenido: texto().max(1000, 'Máximo 1000 caracteres'),
});

// N-207 / D29: `leido: true` lo marca leído y `false` lo vuelve a dejar sin leer («Marcar como no leído»), como
// `actualizarLeidoSchema` del backend. Sin `leido`, con otro tipo o con otros campos: 400.
export const marcarLeido = z.strictObject({
  leido: z.boolean({ error: 'Debe ser verdadero o falso' }),
});
