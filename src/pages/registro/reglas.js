import { z } from 'zod';
import { Rol, TipoColectivo, TipoMedioDeContacto, TipoPronombre } from '../../lib/enums.js';
import { USUARIO_GITHUB, USUARIO_GITLAB, usuarioDeCuenta } from './cuentas.js';

/**
 * Validación del registro, paso por paso, con los textos de la ficha (docs/ux/flujos/tomas-login-registro.md,
 * sección 5). Son las mismas reglas del backend (src/schemas/auth.schema.js y colaboradora.schema.js), así que un 400
 * no debería llegar; si llega, lo maneja la pantalla.
 *
 * Los nombres de los campos son los del formulario, no los del body: `pedido.js` arma el body.
 */

export const PASOS = 3;

const textoRequerido = (mensaje) => z.string().trim().min(1, mensaje);

/**
 * Un grupo de casillas con el mismo nombre (pronombres, habilidades) no siempre llega como lista desde
 * react-hook-form: mientras las casillas se registran de a una (por ejemplo, cuando las habilidades terminan de cargar
 * después de que el paso ya se dibujó), o si hay una sola casilla, el valor puede ser `false` o un texto suelto. Sin
 * esto, el paso no avanza y no hay ningún mensaje que lo explique.
 */
export const comoLista = (valor) =>
  Array.isArray(valor) ? valor : typeof valor === 'string' && valor ? [valor] : [];
const lista = (item) => z.preprocess(comoLista, z.array(item));
const textoOpcional = () => z.string().trim().optional();

/**
 * Largos máximos. Evitan que un texto enorme llegue recién al enviar y que una tarjeta o un perfil se desarmen. Son
 * los mismos del backend (LARGO_MAXIMO en src/schemas/colaboradora.schema.js y colectivo.schema.js): si cambian, cambian
 * en los dos lados.
 */
export const LARGO_MAXIMO = {
  nickname: 40,
  nombre: 60,
  apellido: 60,
  otroPronombre: 30,
  presentacion: 1000,
  nombreColectivo: 100,
  descripcion: 2000,
};
const hasta = (largo) => [largo, `Puede tener hasta ${largo} caracteres.`];
const textoOpcionalHasta = (largo) =>
  z
    .string()
    .trim()
    .max(...hasta(largo))
    .optional();

/**
 * Número de WhatsApp o de SMS. Se acepta como lo escribe la gente («+54 9 11 2332-4212», «(011) 4555-1234»): dígitos,
 * un + al principio, espacios, guiones y paréntesis; nada de letras. Y tiene que tener entre 8 y 15 dígitos, el largo
 * de un número con su código de área (15 es el máximo internacional). Vacío está bien: los medios son opcionales.
 */
export const SOLO_CARACTERES_DE_TELEFONO = /^\+?[\d\s()-]+$/;
const telefono = () =>
  z
    .string()
    .trim()
    .optional()
    .superRefine((valor, ctx) => {
      if (!valor) return;
      if (!SOLO_CARACTERES_DE_TELEFONO.test(valor)) {
        ctx.addIssue({
          code: 'custom',
          message:
            'El número solo puede tener números, espacios, guiones, paréntesis y un + al principio.',
        });
        return;
      }
      const digitos = valor.replace(/\D/g, '').length;
      if (digitos < 8 || digitos > 15) {
        ctx.addIssue({
          code: 'custom',
          message: 'Escribí el número con su código de área, por ejemplo +54 9 11 2332-4212.',
        });
      }
    });

/** Email de contacto: opcional, pero si se escribe tiene que ser un email. */
const emailOpcional = () =>
  z
    .string()
    .trim()
    .optional()
    .refine((valor) => !valor || z.email().safeParse(valor).success, {
      message: 'Escribí el email completo, por ejemplo nombre@ejemplo.com.',
    });

/** Usuario de GitHub o GitLab, ya recortado de la dirección si la pegaron entera (decisión 30). */
const cuentaDe = (formato, mensaje) =>
  z
    .string()
    .trim()
    .optional()
    .refine(
      (valor) => {
        const usuario = usuarioDeCuenta(valor);
        return !usuario || formato.test(usuario);
      },
      { message: mensaje }
    );

// Paso 1, igual para los dos roles
const cuenta = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Escribí tu email.')
    .pipe(z.email('Escribí el email completo, por ejemplo nombre@ejemplo.com.')),
  password: z
    .string()
    .min(1, 'Escribí tu contraseña.')
    .min(8, 'La contraseña tiene que tener al menos 8 caracteres.')
    .max(128, 'La contraseña puede tener hasta 128 caracteres.'),
});

const MENSAJES_INTERNOS = '«Quiero recibir mensajes de los colectivos en la plataforma»';

// Paso 2 de quien colabora
const perfilColaboradora = z
  .object({
    nickname: textoOpcionalHasta(LARGO_MAXIMO.nickname),
    nombre: textoOpcionalHasta(LARGO_MAXIMO.nombre),
    apellido: textoOpcionalHasta(LARGO_MAXIMO.apellido),
    pronombres: lista(z.enum(Object.values(TipoPronombre))),
    otroPronombre: textoOpcionalHasta(LARGO_MAXIMO.otroPronombre),
    presentacion: textoOpcionalHasta(LARGO_MAXIMO.presentacion),
    habilidadIds: lista(z.string()),
    cuentaGithub: cuentaDe(
      USUARIO_GITHUB,
      'Escribí solo tu usuario de GitHub: letras, números y guiones, hasta 39 caracteres.'
    ),
    cuentaGitlab: cuentaDe(
      USUARIO_GITLAB,
      'Escribí solo tu usuario de GitLab: letras, números, puntos, guiones y guiones bajos.'
    ),
    medioEmail: emailOpcional(),
    medioWhatsapp: telefono(),
    medioSms: telefono(),
    aceptaMensajesInternos: z.boolean().default(false),
    aceptaNotificacionesExternas: z.boolean().default(false),
    medioPreferido: z
      .union([z.enum(Object.values(TipoMedioDeContacto)), z.literal('')])
      .default(''),
  })
  .superRefine((datos, ctx) => {
    if (!datos.nickname && !(datos.nombre && datos.apellido)) {
      ctx.addIssue({
        code: 'custom',
        path: ['nickname'],
        message: 'Completá un alias, o tu nombre y tu apellido.',
      });
    }
    if (datos.aceptaNotificacionesExternas && !datos.aceptaMensajesInternos) {
      ctx.addIssue({
        code: 'custom',
        path: ['aceptaNotificacionesExternas'],
        message: `Para guardar esta preferencia, marcá también ${MENSAJES_INTERNOS}.`,
      });
    } else if (datos.aceptaNotificacionesExternas && mediosCargados(datos).length === 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['aceptaNotificacionesExternas'],
        message: 'Para guardar esta preferencia, cargá al menos un medio de contacto.',
      });
    }
    if (datos.medioPreferido && !mediosCargados(datos).includes(datos.medioPreferido)) {
      ctx.addIssue({
        code: 'custom',
        path: ['medioPreferido'],
        message: 'El medio preferido tiene que ser uno de los que cargaste.',
      });
    }
  });

// Paso 2 del colectivo. Una provincia sin localidad no alcanza: o se elige la localidad, o se deja la provincia sin
// elegir (alcance nacional). Así nadie cree que guardó una provincia que el backend no guarda (solo guarda localidades)
const perfilColectivo = z
  .object({
    nombre: textoRequerido('Escribí el nombre del colectivo.').max(
      ...hasta(LARGO_MAXIMO.nombreColectivo)
    ),
    tipoColectivo: z.enum(Object.values(TipoColectivo), 'Elegí qué tipo de organización son.'),
    descripcion: textoRequerido('Contá en pocas palabras qué hace el colectivo.').max(
      ...hasta(LARGO_MAXIMO.descripcion)
    ),
    provinciaId: textoOpcional(),
    localidadId: textoOpcional(),
  })
  .superRefine((datos, ctx) => {
    if (datos.provinciaId && !datos.localidadId) {
      ctx.addIssue({
        code: 'custom',
        path: ['localidadId'],
        message:
          'Elegí la localidad, o dejá la provincia sin elegir si el colectivo trabaja en todo el país.',
      });
    }
  });

/** Los tres medios de contacto fijos del formulario (decisión 58: a lo sumo uno por tipo). */
export const CAMPO_DE_MEDIO = {
  [TipoMedioDeContacto.EMAIL]: 'medioEmail',
  [TipoMedioDeContacto.WHATSAPP]: 'medioWhatsapp',
  [TipoMedioDeContacto.SMS]: 'medioSms',
};

/** Los tipos de medio que tienen un valor cargado. */
export function mediosCargados(valores) {
  return Object.entries(CAMPO_DE_MEDIO)
    .filter(([, campo]) => valores[campo]?.trim())
    .map(([tipo]) => tipo);
}

/** Campos de cada paso, en el orden en que se ven: el del resumen de errores y el del foco. */
export const CAMPOS_POR_PASO = {
  [Rol.COLABORADORA]: {
    1: ['email', 'password'],
    2: [
      'nickname',
      'nombre',
      'apellido',
      'pronombres',
      'otroPronombre',
      'presentacion',
      'habilidadIds',
      'cuentaGithub',
      'cuentaGitlab',
      'medioEmail',
      'medioWhatsapp',
      'medioSms',
      'medioPreferido',
      'aceptaMensajesInternos',
      'aceptaNotificacionesExternas',
    ],
  },
  [Rol.COLECTIVO]: {
    1: ['email', 'password'],
    2: ['nombre', 'tipoColectivo', 'descripcion', 'provinciaId', 'localidadId'],
  },
};

/** En qué paso está un campo del formulario. */
export const pasoDeCampo = (rol, campo) => (CAMPOS_POR_PASO[rol][1].includes(campo) ? 1 : 2);

const ESQUEMA_DE_PASO = {
  [Rol.COLABORADORA]: { 1: cuenta, 2: perfilColaboradora },
  [Rol.COLECTIVO]: { 1: cuenta, 2: perfilColectivo },
};

/** El esquema de un paso (el 3 es el resumen y no tiene campos propios). */
export const esquemaDePaso = (rol, paso) => ESQUEMA_DE_PASO[rol][paso];

/** El esquema del perfil de un rol (el paso 2). Lo usan también Mi perfil y Mi organización, que editan lo mismo. */
export const esquemaDePerfil = (rol) => ESQUEMA_DE_PASO[rol][2];

/** El esquema de todo el formulario de un rol, para react-hook-form. */
export const esquemaDeRegistro = (rol) => ESQUEMA_DE_PASO[rol][1].and(ESQUEMA_DE_PASO[rol][2]);

/** Valores de un formulario vacío. */
export const VACIO = {
  [Rol.COLABORADORA]: {
    email: '',
    password: '',
    nickname: '',
    nombre: '',
    apellido: '',
    pronombres: [],
    otroPronombre: '',
    presentacion: '',
    habilidadIds: [],
    cuentaGithub: '',
    cuentaGitlab: '',
    medioEmail: '',
    medioWhatsapp: '',
    medioSms: '',
    aceptaMensajesInternos: false,
    aceptaNotificacionesExternas: false,
    medioPreferido: '',
  },
  [Rol.COLECTIVO]: {
    email: '',
    password: '',
    nombre: '',
    tipoColectivo: '',
    descripcion: '',
    provinciaId: '',
    localidadId: '',
  },
};
