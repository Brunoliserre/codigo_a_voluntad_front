import { z } from 'zod';
import {
  EstadoColaboracion,
  EstadoProyecto,
  Modalidad,
  Rol,
  TipoColectivo,
  TipoMedioDeContacto,
  TipoPronombre,
  UnidadCompromiso,
} from './dominio.js';

/**
 * Validación de los pedidos, con las mismas reglas que src/schemas/ del backend (origin/dev) para que un
 * formulario reciba el mismo 400 que recibiría con la API real. Los mensajes salen en español de la locale
 * de zod (ver validar() en respuestas.js).
 */

const enumDe = (constantes) => z.enum(Object.values(constantes));
const texto = () => z.string().trim().min(1, 'No puede estar vacío');
const id = () => z.uuid({ error: 'Debe ser un id válido' });
const listaDeIds = () => z.array(id());
const fecha = () => z.iso.datetime({ offset: true, error: 'Debe ser una fecha ISO 8601' });
const algunCampo = (datos) => Object.keys(datos).length > 0;
const MENSAJE_ALGUN_CAMPO = { message: 'Se debe indicar al menos un campo' };

// --- Query ---

const entero = () => z.coerce.number().int('Debe ser un número entero').min(1, 'Debe ser 1 o más');

/** ?pagina=2&limite=10 (por defecto la primera página de 10; el máximo es 50). */
const paginacion = {
  pagina: entero().default(1),
  limite: entero().max(50, 'No puede ser más de 50').default(10),
};

const busqueda = () => z.string().trim().min(1).max(100, 'Debe tener como máximo 100 caracteres');

// ?habilidades=["codigo_uno","codigo_dos"]
const codigosEnQuery = () =>
  z
    .string()
    .transform((valor, ctx) => {
      try {
        return JSON.parse(valor);
      } catch {
        ctx.addIssue({ code: 'custom', message: 'Debe ser una lista JSON' });
        return z.NEVER;
      }
    })
    .pipe(z.array(texto(), { error: 'Debe ser una lista' }).min(1, 'Debe indicar al menos uno'));

const verdaderoOFalso = () =>
  z
    .enum(['true', 'false'], { error: 'Debe ser true o false' })
    .transform((valor) => valor === 'true');

/** Solo paginación: colaboraciones públicas y postulaciones (X-02: hoy el backend no las pagina). */
export const consultaPaginada = z.strictObject({ ...paginacion });

/** GET /colectivos: texto en el nombre y, desde X-02, paginado. */
export const consultaColectivos = z.strictObject({ q: busqueda().optional(), ...paginacion });

/** GET /habilidades: hoy devuelve todo; con X-02 pasa a ser paginado. */
export const consultaHabilidades = z.strictObject({ ...paginacion });

/** GET /proyectos y GET /colectivos/:id/proyectos. */
export const consultaProyectos = z.strictObject({
  q: busqueda().optional(),
  habilidades: codigosEnQuery().optional(),
  estado: enumDe(EstadoProyecto).optional(),
  aceptaPostulaciones: verdaderoOFalso().optional(),
  ...paginacion,
});

/** GET /colaboradoras. */
export const consultaColaboradoras = z.strictObject({
  q: busqueda().optional(),
  habilidades: codigosEnQuery().optional(),
  ...paginacion,
});

/** GET /colaboradoras/:id/mensajes: ?leido=true|false y, desde X-02, paginado. */
export const consultaMensajes = z.strictObject({
  leido: verdaderoOFalso().optional(),
  ...paginacion,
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
  localidadId: z.string().regex(/^\d+$/, 'Debe ser un id de localidad válido').optional(),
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
    localidadId: z
      .string()
      .regex(/^\d+$/, 'Debe ser un id de localidad válido')
      .nullable()
      .optional(),
    tipoColectivo: enumDe(TipoColectivo).optional(),
  })
  .refine(algunCampo, MENSAJE_ALGUN_CAMPO);

export const crearHabilidad = z.strictObject({ titulo: texto(), descripcion: texto() });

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
});

export const actualizarPerfil = z
  .strictObject({
    descripcion: texto().optional(),
    compromiso: compromiso.optional(),
    modalidades: modalidades().optional(),
    habilidadesRequeridasIds: listaDeIds().min(1, 'Debe indicar al menos una').optional(),
    habilidadesOpcionalesIds: listaDeIds().optional(),
    cupo: cupo().nullable().optional(),
  })
  .refine(algunCampo, MENSAJE_ALGUN_CAMPO);

export const crearProyecto = z.strictObject({
  titulo: texto(),
  descripcion: texto(),
  perfiles: z.array(crearPerfil).min(1, 'Debe indicar al menos uno'),
  enlaceSistema: z.url('Debe ser una URL válida').optional(),
  enlaceCodigoFuente: z.url('Debe ser una URL válida').optional(),
  busquedaAbierta: z.boolean().default(true),
  busquedaHasta: fecha().optional(),
});

export const actualizarProyecto = z
  .strictObject({
    titulo: texto().optional(),
    descripcion: texto().optional(),
    enlaceSistema: z.url('Debe ser una URL válida').nullable().optional(),
    enlaceCodigoFuente: z.url('Debe ser una URL válida').nullable().optional(),
    estado: z.literal(EstadoProyecto.FINALIZADO).optional(),
    busquedaAbierta: z.boolean().optional(),
    busquedaHasta: fecha().nullable().optional(),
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

/** D5: la postulación anónima es opcional (checkbox), igual que el backend de hoy. */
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

// N-207 / D29: el backend de hoy solo admite `leido: true`; con N-207 admite también `false` («Marcar como no leído»).
export const marcarLeido = z.strictObject({
  leido: z.boolean({ error: 'Debe ser verdadero o falso' }),
});
