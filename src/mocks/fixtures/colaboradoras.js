import { TipoMedioDeContacto, TipoPronombre } from '../dominio.js';
import { ID } from './ids.js';

/**
 * Colaboradoras. `mediosDeContacto` guarda el valor (privado): el perfil público solo muestra el tipo y el valor
 * sale únicamente en GET /api/colaboradoras/:id/contacto. `nombreVisible` no se guarda: se calcula al responder
 * (nickname, o nombre y apellido), como el backend.
 */

const persona = (id, datos) => ({
  nombre: null,
  apellido: null,
  nickname: null,
  cuentaGithub: null,
  cuentaGitlab: null,
  presentacion: null,
  aceptaMensajesInternos: false,
  aceptaNotificacionesExternas: false,
  medioPreferido: null,
  mediosDeContacto: [],
  pronombres: [],
  habilidadIds: [],
  ...datos,
  id,
});

export const colaboradoras = [
  persona(ID.colaboradora.ana, {
    nickname: 'anadev',
    cuentaGithub: 'anadev',
    presentacion: 'Desarrolladora frontend. Me gusta hacer interfaces claras y accesibles.',
    aceptaMensajesInternos: true,
    aceptaNotificacionesExternas: true,
    medioPreferido: TipoMedioDeContacto.EMAIL,
    mediosDeContacto: [
      { tipo: TipoMedioDeContacto.EMAIL, valor: 'ana@mail.com' },
      { tipo: TipoMedioDeContacto.WHATSAPP, valor: '+54 9 11 5555-0101' },
    ],
    pronombres: [{ pronombre: TipoPronombre.ELLA, otroPronombre: null }],
    habilidadIds: [ID.habilidad.react, ID.habilidad.accesibilidad, ID.habilidad.testing],
  }),
  persona(ID.colaboradora.lucia, {
    nombre: 'Lucía',
    apellido: 'Fernández',
    cuentaGithub: 'lufernandez',
    presentacion: 'Backend con Node y bases de datos. Prefiero colaborar unas horas por semana.',
    aceptaMensajesInternos: true,
    mediosDeContacto: [{ tipo: TipoMedioDeContacto.EMAIL, valor: 'lucia.fernandez@mail.com' }],
    medioPreferido: TipoMedioDeContacto.EMAIL,
    pronombres: [{ pronombre: TipoPronombre.ELLA, otroPronombre: null }],
    habilidadIds: [ID.habilidad.node, ID.habilidad.baseDeDatos, ID.habilidad.devops],
  }),
  persona(ID.colaboradora.tomas, {
    nickname: 'tomi_node',
    cuentaGitlab: 'tomi_node',
    presentacion:
      'Backend y análisis de datos. Por ahora no recibo mensajes dentro de la plataforma.',
    aceptaMensajesInternos: false,
    mediosDeContacto: [{ tipo: TipoMedioDeContacto.SMS, valor: '+54 9 351 555-0103' }],
    pronombres: [{ pronombre: TipoPronombre.EL, otroPronombre: null }],
    habilidadIds: [ID.habilidad.node, ID.habilidad.datos],
  }),
  persona(ID.colaboradora.valentina, {
    nombre: 'Valentina',
    apellido: 'Rojas',
    nickname: 'vale.rojas',
    cuentaGithub: 'valerojas',
    presentacion: 'Diseño de interfaces y documentación. Trabajo con equipos chicos.',
    aceptaMensajesInternos: true,
    aceptaNotificacionesExternas: true,
    medioPreferido: TipoMedioDeContacto.WHATSAPP,
    mediosDeContacto: [
      { tipo: TipoMedioDeContacto.WHATSAPP, valor: '+54 9 261 555-0104' },
      { tipo: TipoMedioDeContacto.EMAIL, valor: 'vale.rojas@mail.com' },
    ],
    pronombres: [{ pronombre: TipoPronombre.ELLE, otroPronombre: null }],
    habilidadIds: [ID.habilidad.uxUi, ID.habilidad.documentacion, ID.habilidad.react],
  }),
  persona(ID.colaboradora.marti, {
    nickname: 'marti_mobile',
    presentacion: 'Desarrollo móvil y pruebas automatizadas.',
    aceptaMensajesInternos: true,
    mediosDeContacto: [{ tipo: TipoMedioDeContacto.EMAIL, valor: 'marti@mail.com' }],
    pronombres: [{ pronombre: TipoPronombre.OTRO, otroPronombre: 'elli' }],
    habilidadIds: [ID.habilidad.mobile, ID.habilidad.testing],
  }),
  persona(ID.colaboradora.camila, {
    nombre: 'Camila',
    apellido: 'Ibáñez',
    presentacion: 'Frontend con React. Quiero sumar experiencia en proyectos con impacto.',
    aceptaMensajesInternos: true,
    mediosDeContacto: [{ tipo: TipoMedioDeContacto.EMAIL, valor: 'camila.ibanez@mail.com' }],
    medioPreferido: TipoMedioDeContacto.EMAIL,
    pronombres: [{ pronombre: TipoPronombre.ELLA, otroPronombre: null }],
    habilidadIds: [ID.habilidad.react, ID.habilidad.uxUi],
  }),
  persona(ID.colaboradora.sinContacto, {
    nickname: 'sin_contacto',
    presentacion: 'Diseño UX. Todavía no cargué medios de contacto.',
    aceptaMensajesInternos: true,
    habilidadIds: [ID.habilidad.uxUi],
  }),
];
