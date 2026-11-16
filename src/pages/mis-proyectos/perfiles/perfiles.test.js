import { describe, expect, test } from 'vitest';
import { MENSAJES, perfilACuerpo, valoresVacios } from '../alta/esquemaDeAlta.js';
import {
  MOTIVOS_PARA_NO_QUITAR,
  aCambiosDePerfil,
  cuerpoParaAbrirLaBusqueda,
  cuerpoParaCerrarLaBusqueda,
  esquemaDeEdicionDePerfil,
  estadoDeBusqueda,
  hayCambiosDePerfil,
  mensajeCupoMenorQueOcupados,
  motivoParaNoQuitar,
  ocupadosDelPerfil,
  valoresDePerfil,
} from './perfiles.js';

const REACT = { id: 'hab-react', titulo: 'Desarrollo web con React' };
const NODE = { id: 'hab-node', titulo: 'Desarrollo backend con Node' };

const perfil = (cambios = {}) => ({
  id: 'perfil-1',
  descripcion: 'Back-end',
  compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 6 },
  modalidades: ['GRATUITA'],
  cupo: 2,
  habilidadesRequeridas: [NODE],
  habilidadesOpcionales: [REACT],
  ...cambios,
});

const proyecto = (cambios = {}) => ({
  perfiles: [perfil(), perfil({ id: 'perfil-2', descripcion: 'Diseño' })],
  colaboraciones: [],
  busquedaAbierta: true,
  busquedaHasta: null,
  ...cambios,
});

describe('ocupadosDelPerfil', () => {
  test('cuenta solo las ACEPTADAS de ese perfil: las finalizadas ya no ocupan lugar', () => {
    const colaboraciones = [
      { estado: 'ACEPTADA', perfilId: 'perfil-1' },
      { estado: 'ACEPTADA', perfilId: 'perfil-1' },
      { estado: 'ACEPTADA', perfilId: 'perfil-2' },
      { estado: 'FINALIZADA', perfilId: 'perfil-1' },
    ];

    expect(ocupadosDelPerfil(proyecto({ colaboraciones }), 'perfil-1')).toBe(2);
    expect(ocupadosDelPerfil(proyecto({ colaboraciones }), 'perfil-2')).toBe(1);
    expect(ocupadosDelPerfil(proyecto(), 'perfil-1')).toBe(0);
  });
});

describe('valoresDePerfil', () => {
  test('toma los campos del perfil como los escribe la persona', () => {
    expect(valoresDePerfil(perfil())).toEqual({
      nombre: 'Back-end',
      cantidad: '6',
      unidad: 'HORAS_SEMANALES',
      modalidades: ['GRATUITA'],
      habilidadesRequeridasIds: ['hab-node'],
      habilidadesOpcionalesIds: ['hab-react'],
      cupo: '2',
    });
  });

  test('un perfil sin cupo queda con el cupo vacío', () => {
    expect(valoresDePerfil(perfil({ cupo: null })).cupo).toBe('');
  });

  test('es el cuerpo de la API de vuelta: valores y cuerpo coinciden', () => {
    expect(perfilACuerpo(valoresDePerfil(perfil()))).toEqual({
      descripcion: 'Back-end',
      compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 6 },
      modalidades: ['GRATUITA'],
      habilidadesRequeridasIds: ['hab-node'],
      habilidadesOpcionalesIds: ['hab-react'],
      cupo: 2,
    });
  });
});

describe('aCambiosDePerfil: el cuerpo del PATCH', () => {
  const valores = (cambios = {}) => ({ ...valoresDePerfil(perfil()), ...cambios });

  test('sin tocar nada no hay cambios', () => {
    expect(aCambiosDePerfil(valores(), perfil())).toEqual({});
    expect(hayCambiosDePerfil(valores(), perfil())).toBe(false);
  });

  test('cambiar solo el cupo manda solo el cupo', () => {
    expect(aCambiosDePerfil(valores({ cupo: '3' }), perfil())).toEqual({ cupo: 3 });
  });

  test('vaciar el cupo quita el límite: se manda null', () => {
    expect(aCambiosDePerfil(valores({ cupo: '' }), perfil())).toEqual({ cupo: null });
    expect(aCambiosDePerfil(valores({ cupo: '  ' }), perfil())).toEqual({ cupo: null });
  });

  test('poner un cupo a un perfil sin límite lo manda como número', () => {
    const sinLimite = perfil({ cupo: null });
    expect(aCambiosDePerfil({ ...valoresDePerfil(sinLimite), cupo: '4' }, sinLimite)).toEqual({
      cupo: 4,
    });
  });

  test('un perfil sin límite que sigue sin límite no manda el cupo', () => {
    const sinLimite = perfil({ cupo: null });
    expect(aCambiosDePerfil(valoresDePerfil(sinLimite), sinLimite)).toEqual({});
  });

  test('el nombre va como `descripcion`, sin los espacios de los costados', () => {
    expect(aCambiosDePerfil(valores({ nombre: ' Servidor ' }), perfil())).toEqual({
      descripcion: 'Servidor',
    });
    expect(aCambiosDePerfil(valores({ nombre: '  Back-end  ' }), perfil())).toEqual({});
  });

  test('la dedicación va entera si cambió la cantidad o la unidad', () => {
    expect(aCambiosDePerfil(valores({ cantidad: '10' }), perfil())).toEqual({
      compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 10 },
    });
    expect(aCambiosDePerfil(valores({ unidad: 'HORAS_MENSUALES' }), perfil())).toEqual({
      compromiso: { unidad: 'HORAS_MENSUALES', cantidad: 6 },
    });
  });

  test('las listas se comparan sin importar el orden', () => {
    const dos = perfil({ modalidades: ['GRATUITA', 'CON_INCENTIVO'] });
    expect(
      aCambiosDePerfil({ ...valoresDePerfil(dos), modalidades: ['CON_INCENTIVO', 'GRATUITA'] }, dos)
    ).toEqual({});
    expect(
      aCambiosDePerfil(valores({ habilidadesRequeridasIds: ['hab-node', 'hab-ux'] }), perfil())
    ).toEqual({ habilidadesRequeridasIds: ['hab-node', 'hab-ux'] });
    expect(aCambiosDePerfil(valores({ habilidadesOpcionalesIds: [] }), perfil())).toEqual({
      habilidadesOpcionalesIds: [],
    });
  });

  test('varios cambios a la vez mandan solo esos campos', () => {
    expect(
      aCambiosDePerfil(valores({ cupo: '5', modalidades: ['CON_INCENTIVO'] }), perfil())
    ).toEqual({
      cupo: 5,
      modalidades: ['CON_INCENTIVO'],
    });
  });
});

describe('esquemaDeEdicionDePerfil: el cupo no puede ser menor que los ocupados', () => {
  const valoresDelFormulario = (cupo) => ({ ...valoresDePerfil(perfil()), cupo });
  const errorDelCupo = (ocupados, cupo) => {
    const resultado = esquemaDeEdicionDePerfil(ocupados).safeParse(valoresDelFormulario(cupo));
    return resultado.success ? null : resultado.error.issues.map((i) => i.message);
  };

  test.each([
    [2, '1', 'El cupo no puede ser menor que las 2 personas que ya aceptaste en este perfil.'],
    [1, '0', MENSAJES.cupo],
    [3, '2', 'El cupo no puede ser menor que las 3 personas que ya aceptaste en este perfil.'],
  ])('con %i ocupados, un cupo de %s se rechaza', (ocupados, cupo, mensaje) => {
    expect(errorDelCupo(ocupados, cupo)).toEqual([mensaje]);
  });

  test('con una persona ocupando lugar el mensaje va en singular', () => {
    expect(mensajeCupoMenorQueOcupados(1)).toBe(
      'El cupo no puede ser menor que la persona que ya aceptaste en este perfil.'
    );
  });

  test.each([
    [2, '2'],
    [2, '5'],
    [2, ''],
    [0, '1'],
  ])('con %i ocupados, un cupo de %j es válido (vacío es sin límite)', (ocupados, cupo) => {
    expect(errorDelCupo(ocupados, cupo)).toBeNull();
  });

  test('conserva las reglas del alta: sin nombre no pasa', () => {
    const resultado = esquemaDeEdicionDePerfil(0).safeParse({
      ...valoresDelFormulario('2'),
      nombre: '',
    });
    expect(resultado.success).toBe(false);
    expect(resultado.error.issues[0].message).toBe(MENSAJES.nombre);
  });
});

describe('motivoParaNoQuitar', () => {
  test('un perfil sin colaboraciones, con otros en el proyecto, se puede quitar', () => {
    expect(motivoParaNoQuitar(proyecto(), perfil())).toBeNull();
  });

  test('un proyecto con un solo perfil no deja quitarlo', () => {
    expect(motivoParaNoQuitar(proyecto({ perfiles: [perfil()] }), perfil())).toBe(
      MOTIVOS_PARA_NO_QUITAR.unico
    );
  });

  test('un perfil con alguien aceptado o que ya participó no se puede quitar', () => {
    for (const estado of ['ACEPTADA', 'FINALIZADA']) {
      const colaboraciones = [{ estado, perfilId: 'perfil-1' }];
      expect(motivoParaNoQuitar(proyecto({ colaboraciones }), perfil())).toBe(
        MOTIVOS_PARA_NO_QUITAR.conPostulaciones
      );
    }
  });

  test('las colaboraciones de otro perfil no cuentan', () => {
    const colaboraciones = [{ estado: 'ACEPTADA', perfilId: 'perfil-2' }];
    expect(motivoParaNoQuitar(proyecto({ colaboraciones }), perfil())).toBeNull();
  });
});

describe('estadoDeBusqueda', () => {
  const AHORA = new Date('2026-11-15T12:00:00-03:00');
  // La búsqueda es del perfil: el estado sale de sus campos
  const conBusqueda = (cambios = {}) =>
    perfil({ busquedaAbierta: true, busquedaHasta: null, ...cambios });

  test('abierta y sin fecha: recibe postulaciones', () => {
    expect(estadoDeBusqueda(conBusqueda(), AHORA)).toEqual({
      recibe: true,
      vencida: false,
      hasta: null,
    });
  });

  test('abierta con una fecha por delante: recibe y dice hasta cuándo', () => {
    const hasta = '2026-11-30T23:59:59-03:00';
    expect(estadoDeBusqueda(conBusqueda({ busquedaHasta: hasta }), AHORA)).toEqual({
      recibe: true,
      vencida: false,
      hasta,
    });
  });

  test('abierta con la fecha ya pasada: está vencida y no recibe', () => {
    const hasta = '2026-11-10T23:59:59-03:00';
    expect(estadoDeBusqueda(conBusqueda({ busquedaHasta: hasta }), AHORA)).toEqual({
      recibe: false,
      vencida: true,
      hasta,
    });
  });

  test('cerrada a mano: no recibe y no está vencida, aunque la fecha haya pasado', () => {
    const estado = estadoDeBusqueda(
      conBusqueda({ busquedaAbierta: false, busquedaHasta: '2026-11-10T23:59:59-03:00' }),
      AHORA
    );
    expect(estado.recibe).toBe(false);
    expect(estado.vencida).toBe(false);
  });

  test('manda lo que dice `aceptaPostulaciones` del perfil si viene', () => {
    expect(estadoDeBusqueda(conBusqueda({ aceptaPostulaciones: false }), AHORA).recibe).toBe(false);
  });
});

describe('cuerpos para cerrar y abrir la búsqueda', () => {
  test('cerrarla manda solo busquedaAbierta: false', () => {
    expect(cuerpoParaCerrarLaBusqueda()).toEqual({ busquedaAbierta: false });
  });

  test('abrirla con fecha la manda al final del día, hora de Argentina', () => {
    expect(cuerpoParaAbrirLaBusqueda('2026-12-31')).toEqual({
      busquedaAbierta: true,
      busquedaHasta: '2026-12-31T23:59:59-03:00',
    });
  });

  test('abrirla sin fecha manda busquedaHasta: null explícito', () => {
    expect(cuerpoParaAbrirLaBusqueda('')).toEqual({ busquedaAbierta: true, busquedaHasta: null });
    expect(cuerpoParaAbrirLaBusqueda(undefined)).toEqual({
      busquedaAbierta: true,
      busquedaHasta: null,
    });
  });
});

describe('valores vacíos del alta', () => {
  test('perfilACuerpo no manda el cupo si está vacío', () => {
    expect(perfilACuerpo(valoresVacios().perfiles[0])).not.toHaveProperty('cupo');
  });
});
