import { describe, expect, test } from 'vitest';
import { Modalidad, UnidadCompromiso } from '../../../lib/enums.js';
import {
  CAMPOS_DEL_PASO,
  MENSAJES,
  PASOS,
  aCuerpo,
  erroresDelPaso,
  esquemaDeAlta,
  hoyComoFecha,
  pasoDeCampo,
  perfilDeCampo,
  perfilVacio,
  tieneContenido,
  valoresVacios,
} from './esquemaDeAlta.js';

const HOY = '2026-11-15';

const perfilCompleto = (cambios = {}) => ({
  nombre: 'Back-end',
  cantidad: '6',
  unidad: UnidadCompromiso.HORAS_SEMANALES,
  modalidades: [Modalidad.GRATUITA],
  habilidadesRequeridasIds: ['hab-1'],
  habilidadesOpcionalesIds: [],
  cupo: '',
  ...cambios,
});

const valoresCompletos = (cambios = {}) => ({
  titulo: '  Sistema de turnos ',
  descripcion: 'Para el comedor',
  enlaceSistema: '',
  enlaceCodigoFuente: '',
  perfiles: [perfilCompleto()],
  busquedaAbierta: true,
  busquedaHasta: '',
  ...cambios,
});

const mensajesDe = (valores, hoy = HOY) => {
  const resultado = esquemaDeAlta(hoy).safeParse(valores);
  return resultado.success
    ? {}
    : Object.fromEntries(resultado.error.issues.map((i) => [i.path.join('.'), i.message]));
};

describe('esquemaDeAlta: las frases de la ficha junto a cada campo', () => {
  test('un formulario completo es válido', () => {
    expect(mensajesDe(valoresCompletos())).toEqual({});
  });

  test('el formulario vacío marca los campos obligatorios del primer paso y del perfil', () => {
    expect(mensajesDe(valoresVacios())).toEqual({
      titulo: MENSAJES.titulo,
      descripcion: MENSAJES.descripcion,
      'perfiles.0.nombre': MENSAJES.nombre,
      'perfiles.0.cantidad': MENSAJES.cantidad,
      'perfiles.0.modalidades': MENSAJES.modalidades,
      'perfiles.0.habilidadesRequeridasIds': MENSAJES.habilidades,
    });
  });

  test.each(['', '   '])('el título y la descripción en blanco (%j) no valen', (blanco) => {
    expect(mensajesDe(valoresCompletos({ titulo: blanco, descripcion: blanco }))).toEqual({
      titulo: MENSAJES.titulo,
      descripcion: MENSAJES.descripcion,
    });
  });

  test.each([
    'https://github.com/colectivo/turnos',
    'http://sitio.example.org/app',
    ' https://a.io ',
  ])('el enlace %j es válido', (enlace) => {
    expect(
      mensajesDe(valoresCompletos({ enlaceSistema: enlace, enlaceCodigoFuente: enlace }))
    ).toEqual({});
  });

  test.each(['github.com/colectivo', 'ftp://sitio.example.org', 'https://', 'no es un enlace'])(
    'el enlace %j se rechaza con la frase de los enlaces',
    (enlace) => {
      expect(mensajesDe(valoresCompletos({ enlaceSistema: enlace }))).toEqual({
        enlaceSistema: MENSAJES.enlace,
      });
    }
  );

  test.each(['', '0', '-3', 'abc', '  '])('la dedicación %j no vale', (cantidad) => {
    expect(mensajesDe(valoresCompletos({ perfiles: [perfilCompleto({ cantidad })] }))).toEqual({
      'perfiles.0.cantidad': MENSAJES.cantidad,
    });
  });

  test.each(['1', '6', '2.5'])('la dedicación %j vale', (cantidad) => {
    expect(mensajesDe(valoresCompletos({ perfiles: [perfilCompleto({ cantidad })] }))).toEqual({});
  });

  test.each(['', '  ', '1', '25'])('el cupo %j vale: vacío es sin límite', (cupo) => {
    expect(mensajesDe(valoresCompletos({ perfiles: [perfilCompleto({ cupo })] }))).toEqual({});
  });

  test.each(['0', '-1', '1.5', 'dos'])('el cupo %j se rechaza con la frase del cupo', (cupo) => {
    expect(mensajesDe(valoresCompletos({ perfiles: [perfilCompleto({ cupo })] }))).toEqual({
      'perfiles.0.cupo': MENSAJES.cupo,
    });
  });

  test('la fecha de cierre tiene que ser hoy o después; vacía vale', () => {
    expect(mensajesDe(valoresCompletos({ busquedaHasta: HOY }))).toEqual({});
    expect(mensajesDe(valoresCompletos({ busquedaHasta: '2027-01-31' }))).toEqual({});
    expect(mensajesDe(valoresCompletos({ busquedaHasta: '' }))).toEqual({});
    expect(mensajesDe(valoresCompletos({ busquedaHasta: '2026-11-14' }))).toEqual({
      busquedaHasta: MENSAJES.fecha,
    });
  });

  test('sin perfiles pide agregar uno', () => {
    expect(mensajesDe(valoresCompletos({ perfiles: [] }))).toEqual({
      perfiles: MENSAJES.sinPerfiles,
    });
  });
});

describe('erroresDelPaso', () => {
  test('cada paso cuenta solo sus campos, en el orden del formulario y uno por campo', () => {
    const valores = valoresCompletos({
      titulo: '',
      enlaceSistema: 'mal',
      perfiles: [perfilCompleto({ nombre: '', cupo: '0' })],
      busquedaHasta: '2020-01-01',
    });

    expect(erroresDelPaso(valores, PASOS.DATOS, HOY)).toEqual([
      { campo: 'titulo', mensaje: MENSAJES.titulo },
      { campo: 'enlaceSistema', mensaje: MENSAJES.enlace },
    ]);
    expect(erroresDelPaso(valores, PASOS.PERFILES, HOY)).toEqual([
      { campo: 'perfiles.0.nombre', mensaje: MENSAJES.nombre },
      { campo: 'perfiles.0.cupo', mensaje: MENSAJES.cupo },
    ]);
    expect(erroresDelPaso(valores, PASOS.REVISION, HOY)).toEqual([
      { campo: 'busquedaHasta', mensaje: MENSAJES.fecha },
    ]);
  });

  test('con todo bien, ningún paso tiene errores', () => {
    for (const paso of Object.values(PASOS)) {
      expect(erroresDelPaso(valoresCompletos(), paso, HOY)).toEqual([]);
    }
  });

  test('los errores de dos perfiles salen en el orden de los perfiles', () => {
    const valores = valoresCompletos({
      perfiles: [perfilCompleto({ cupo: 'x' }), perfilCompleto({ nombre: '' })],
    });

    expect(erroresDelPaso(valores, PASOS.PERFILES, HOY).map((e) => e.campo)).toEqual([
      'perfiles.0.cupo',
      'perfiles.1.nombre',
    ]);
  });
});

describe('pasoDeCampo y perfilDeCampo', () => {
  test.each([
    ['titulo', 1],
    ['enlaceCodigoFuente', 1],
    ['perfiles', 2],
    ['perfiles.3.cupo', 2],
    ['busquedaAbierta', 3],
    ['busquedaHasta', 3],
    ['algo.desconocido', 1],
  ])('%s es del paso %i', (campo, paso) => {
    expect(pasoDeCampo(campo)).toBe(paso);
  });

  test('los campos de cada paso son los del formulario', () => {
    expect(Object.values(CAMPOS_DEL_PASO).flat()).toEqual([
      'titulo',
      'descripcion',
      'enlaceSistema',
      'enlaceCodigoFuente',
      'perfiles',
      'busquedaAbierta',
      'busquedaHasta',
    ]);
  });

  test('el perfil de un campo sale de su índice', () => {
    expect(perfilDeCampo('perfiles.2.cupo')).toBe(2);
    expect(perfilDeCampo('perfiles.0')).toBe(0);
    expect(perfilDeCampo('perfiles')).toBeNull();
    expect(perfilDeCampo('titulo')).toBeNull();
  });
});

describe('aCuerpo: el cuerpo de POST /proyectos', () => {
  test('arma el cuerpo que espera la API desde lo que escribió la persona', () => {
    const cuerpo = aCuerpo(
      valoresCompletos({
        enlaceSistema: ' https://turnos.example.org ',
        busquedaHasta: '2026-12-31',
        perfiles: [
          perfilCompleto({
            nombre: ' Diseño UX/UI ',
            cantidad: '2.5',
            unidad: UnidadCompromiso.HORAS_MENSUALES,
            modalidades: [Modalidad.GRATUITA, Modalidad.CON_INCENTIVO],
            habilidadesOpcionalesIds: ['hab-2'],
            cupo: '3',
          }),
        ],
      })
    );

    expect(cuerpo).toEqual({
      titulo: 'Sistema de turnos',
      descripcion: 'Para el comedor',
      enlaceSistema: 'https://turnos.example.org',
      perfiles: [
        {
          busquedaAbierta: true,
          busquedaHasta: '2026-12-31T23:59:59-03:00',
          descripcion: 'Diseño UX/UI',
          compromiso: { unidad: 'HORAS_MENSUALES', cantidad: 2.5 },
          modalidades: ['GRATUITA', 'CON_INCENTIVO'],
          habilidadesRequeridasIds: ['hab-1'],
          habilidadesOpcionalesIds: ['hab-2'],
          cupo: 3,
        },
      ],
    });
  });

  test('lo vacío no se manda: ni enlaces, ni cupo, ni fecha', () => {
    const cuerpo = aCuerpo(valoresCompletos());

    expect(cuerpo).not.toHaveProperty('enlaceSistema');
    expect(cuerpo).not.toHaveProperty('enlaceCodigoFuente');
    expect(cuerpo).not.toHaveProperty('busquedaAbierta');
    expect(cuerpo).not.toHaveProperty('busquedaHasta');
    expect(cuerpo.perfiles[0]).not.toHaveProperty('busquedaHasta');
    expect(cuerpo.perfiles[0]).not.toHaveProperty('cupo');
  });

  test('la búsqueda es de cada perfil: se manda en todos, no en el proyecto', () => {
    const cuerpo = aCuerpo(
      valoresCompletos({
        busquedaAbierta: false,
        busquedaHasta: '2026-12-31',
        perfiles: [perfilCompleto(), perfilCompleto({ nombre: 'Back-end' })],
      })
    );

    expect(cuerpo).not.toHaveProperty('busquedaAbierta');
    expect(cuerpo.perfiles.map((p) => p.busquedaAbierta)).toEqual([false, false]);
    expect(cuerpo.perfiles.map((p) => p.busquedaHasta)).toEqual([
      '2026-12-31T23:59:59-03:00',
      '2026-12-31T23:59:59-03:00',
    ]);
  });
});

describe('valores iniciales y borrador', () => {
  test('arranca con un perfil vacío, la convocatoria abierta y sin nada escrito', () => {
    expect(valoresVacios().perfiles).toEqual([perfilVacio()]);
    expect(valoresVacios().busquedaAbierta).toBe(true);
    expect(tieneContenido(valoresVacios())).toBe(false);
  });

  test('cada llamada devuelve valores nuevos: un perfil no se comparte entre formularios', () => {
    expect(valoresVacios().perfiles[0]).not.toBe(valoresVacios().perfiles[0]);
  });

  test('con algo escrito hay contenido; cambiar solo la convocatoria no cuenta', () => {
    expect(tieneContenido({ ...valoresVacios(), titulo: 'Turnos' })).toBe(true);
    expect(
      tieneContenido({ ...valoresVacios(), perfiles: [{ ...perfilVacio(), nombre: 'Back' }] })
    ).toBe(true);
    expect(tieneContenido({ ...valoresVacios(), busquedaAbierta: false })).toBe(false);
  });

  test('hoyComoFecha es año-mes-día de la zona de la persona', () => {
    expect(hoyComoFecha(new Date(2026, 10, 5))).toBe('2026-11-05');
  });
});
