import { describe, expect, test } from 'vitest';
import {
  ESTADOS_DE_PARTICIPACION,
  EstadoColaboracion,
  EstadoDeEnvio,
  EstadoEntregaExterna,
  EstadoProyecto,
  Modalidad,
  ORDENES,
  ORDENES_DE_PROYECTOS,
  OrigenBaja,
  ROTULO_DESCONOCIDO,
  Rol,
  TipoColectivo,
  TipoMedioDeContacto,
  TipoPronombre,
  Tono,
  UnidadCompromiso,
  opciones,
  rotulo,
  rotuloDeColaboracion,
  tono,
  tonoDeColaboracion,
} from './enums.js';

// Valores esperados: copiados de ddsw-martes-2c2026-backend-group-7, rama origin/main (39b0251). Si el
// backend cambia un valor, el test del enum correspondiente falla y hay que actualizar enums.js.
const DEL_BACKEND = [
  {
    nombre: 'EstadoProyecto',
    enumeracion: EstadoProyecto,
    archivo: 'src/domain/proyecto/estado.js (Estado)',
    valores: ['FINALIZADO', 'ACTIVO', 'PAUSADO', 'CANCELADO'],
    conTono: true,
  },
  {
    nombre: 'EstadoColaboracion',
    enumeracion: EstadoColaboracion,
    archivo: 'src/domain/colaboracion/estado-colaboracion.js',
    valores: ['PENDIENTE', 'ACEPTADA', 'RECHAZADA', 'FINALIZADA', 'CANCELADA'],
    conTono: true,
  },
  {
    nombre: 'OrigenBaja',
    enumeracion: OrigenBaja,
    archivo: 'src/domain/colaboracion/estado-colaboracion.js',
    valores: ['COLECTIVO', 'COLABORADORA', 'CIERRE_DEL_PROYECTO'],
  },
  {
    nombre: 'TipoPronombre',
    enumeracion: TipoPronombre,
    archivo: 'src/domain/colaboradora/tipo-pronombre.js',
    valores: ['EL', 'ELLA', 'ELLE', 'OTRO'],
  },
  {
    nombre: 'TipoMedioDeContacto',
    enumeracion: TipoMedioDeContacto,
    archivo: 'src/domain/colaboradora/tipo-medio-de-contacto.js',
    valores: ['EMAIL', 'WHATSAPP', 'SMS'],
  },
  {
    nombre: 'TipoColectivo',
    enumeracion: TipoColectivo,
    archivo: 'src/domain/colectivo/tipo-colectivo.js',
    valores: ['FUNDACION', 'ASOCIACION_BARRIAL', 'ONG', 'ASAMBLEA'],
  },
  {
    nombre: 'UnidadCompromiso',
    enumeracion: UnidadCompromiso,
    archivo: 'src/domain/compromiso/unidad-compromiso.js',
    valores: ['HORAS_TOTALES', 'HORAS_SEMANALES', 'HORAS_MENSUALES'],
  },
  {
    nombre: 'Modalidad',
    enumeracion: Modalidad,
    archivo: 'src/domain/perfil/modalidad.js',
    valores: ['GRATUITA', 'CON_INCENTIVO', 'CONTRATACION_EVENTUAL'],
  },
  {
    nombre: 'EstadoDeEnvio',
    enumeracion: EstadoDeEnvio,
    archivo: 'src/domain/mensajeria/estado-de-envio.js',
    valores: ['ENVIADO', 'FALLIDO'],
    conTono: true,
  },
  {
    nombre: 'EstadoEntregaExterna',
    enumeracion: EstadoEntregaExterna,
    archivo: 'src/domain/mensajeria/estado-entrega-externa.js',
    valores: ['NO_APLICA', 'ENVIADA', 'FALLIDA'],
    conTono: true,
  },
  {
    nombre: 'Rol',
    enumeracion: Rol,
    archivo: 'src/domain/usuario/rol.js',
    valores: ['COLECTIVO', 'COLABORADORA', 'ADMIN'],
  },
];

describe.each(DEL_BACKEND)('$nombre', ({ enumeracion, archivo, valores, conTono }) => {
  test(`coincide con los valores del backend (${archivo})`, () => {
    expect(Object.values(enumeracion).sort()).toEqual([...valores].sort());
    // Como en el backend, la clave y el valor son el mismo texto
    expect(Object.keys(enumeracion).sort()).toEqual([...valores].sort());
  });

  test('está congelado', () => {
    expect(Object.isFrozen(enumeracion)).toBe(true);
  });

  test('cada valor tiene un rótulo en español y las opciones los ofrecen todos una vez', () => {
    const lista = opciones(enumeracion);

    expect(lista.map((o) => o.valor).sort()).toEqual([...valores].sort());
    for (const { valor, rotulo: texto } of lista) {
      expect(texto).toBeTruthy();
      // Nada de valores crudos con guion bajo («CON_INCENTIVO»)
      expect(texto).not.toContain('_');
      expect(rotulo(enumeracion, valor)).toBe(texto);
    }
  });

  test('los rótulos están en voz neutra (D22)', () => {
    for (const { rotulo: texto } of opciones(enumeracion)) {
      expect(texto).not.toMatch(/voluntari[ao]s?|colaboradora/i);
    }
  });

  test('los tonos existen y solo los tienen los enums que se muestran como estado', () => {
    const tonosValidos = Object.values(Tono);
    for (const valor of valores) {
      const t = tono(enumeracion, valor);
      expect(tonosValidos).toContain(t);
      if (!conTono) expect(t).toBe(Tono.NEUTRO);
    }
  });
});

// src/schemas/comunes.schema.js del backend: ORDENES = { RECIENTES: 'recientes', ANTIGUOS: 'antiguos' }. Va aparte
// porque, a diferencia de los demás, la clave no es igual al valor
describe('ORDENES', () => {
  test('coincide con el backend (comunes.schema.js) y está congelado', () => {
    expect(ORDENES).toEqual({ RECIENTES: 'recientes', ANTIGUOS: 'antiguos' });
    expect(Object.isFrozen(ORDENES)).toBe(true);
  });

  test('tiene rótulos en español, con el más reciente primero, y no es un estado', () => {
    expect(opciones(ORDENES)).toEqual([
      { valor: 'recientes', rotulo: 'Más recientes' },
      { valor: 'antiguos', rotulo: 'Más antiguos' },
    ]);
    expect(rotulo(ORDENES, ORDENES.ANTIGUOS)).toBe('Más antiguos');
    expect(rotulo(ORDENES, 'por_nombre')).toBe(ROTULO_DESCONOCIDO);
    expect(tono(ORDENES, ORDENES.RECIENTES)).toBe(Tono.NEUTRO);
  });
});

// src/schemas/proyecto.schema.js del backend: ORDENES_DE_PROYECTOS suma titulo, avance y cierre a los dos de ORDENES
describe('ORDENES_DE_PROYECTOS', () => {
  test('coincide con el backend y está congelado', () => {
    expect(ORDENES_DE_PROYECTOS).toEqual({
      RECIENTES: 'recientes',
      ANTIGUOS: 'antiguos',
      TITULO: 'titulo',
      AVANCE: 'avance',
      CIERRE: 'cierre',
    });
    expect(Object.isFrozen(ORDENES_DE_PROYECTOS)).toBe(true);
  });

  test('tiene rótulos en español, con los dos de siempre primero', () => {
    expect(opciones(ORDENES_DE_PROYECTOS)).toEqual([
      { valor: 'recientes', rotulo: 'Más recientes' },
      { valor: 'antiguos', rotulo: 'Más antiguos' },
      { valor: 'titulo', rotulo: 'Título (A a Z)' },
      { valor: 'avance', rotulo: 'Mayor avance' },
      { valor: 'cierre', rotulo: 'Cierre más próximo' },
    ]);
    expect(rotulo(ORDENES_DE_PROYECTOS, 'por_nombre')).toBe(ROTULO_DESCONOCIDO);
  });
});

describe('ESTADOS_DE_PARTICIPACION', () => {
  test('coincide con el backend: aceptada y finalizada (estado-colaboracion.js)', () => {
    expect([...ESTADOS_DE_PARTICIPACION]).toEqual(['ACEPTADA', 'FINALIZADA']);
    expect(Object.isFrozen(ESTADOS_DE_PARTICIPACION)).toBe(true);
  });
});

describe('rotulo', () => {
  test('devuelve los rótulos acordados', () => {
    expect(rotulo(EstadoProyecto, 'ACTIVO')).toBe('Activo');
    expect(rotulo(EstadoProyecto, EstadoProyecto.PAUSADO)).toBe('Pausado');
    expect(rotulo(EstadoColaboracion, EstadoColaboracion.PENDIENTE)).toBe('Pendiente');
    expect(rotulo(EstadoColaboracion, EstadoColaboracion.ACEPTADA)).toBe('Aceptada');
    expect(rotulo(Rol, Rol.COLABORADORA)).toBe('Persona que colabora');
    expect(rotulo(TipoColectivo, TipoColectivo.ASOCIACION_BARRIAL)).toBe('Asociación barrial');
  });

  test('un valor desconocido o ausente no se muestra crudo', () => {
    expect(rotulo(EstadoProyecto, 'ARCHIVADO')).toBe(ROTULO_DESCONOCIDO);
    expect(rotulo(EstadoProyecto, undefined)).toBe(ROTULO_DESCONOCIDO);
    expect(rotulo(EstadoProyecto, null)).toBe(ROTULO_DESCONOCIDO);
    // Nombres heredados de Object.prototype tampoco cuentan como valores
    expect(rotulo(EstadoProyecto, 'constructor')).toBe(ROTULO_DESCONOCIDO);
  });

  test('algo que no es un enum del módulo es un error de programación', () => {
    expect(() => rotulo({ ACTIVO: 'ACTIVO' }, 'ACTIVO')).toThrow(TypeError);
    expect(() => opciones(undefined)).toThrow(TypeError);
    expect(() => tono('ACTIVO', 'ACTIVO')).toThrow(TypeError);
  });
});

describe('rotuloDeColaboracion (rótulos para el colectivo, decisión 38)', () => {
  test('CANCELADA sin cierre es «Retirada» y FINALIZADA es «Dada de baja»', () => {
    expect(rotuloDeColaboracion('CANCELADA')).toBe('Retirada');
    expect(rotuloDeColaboracion('CANCELADA', null)).toBe('Retirada');
    expect(rotuloDeColaboracion('CANCELADA', 'COLABORADORA')).toBe('Retirada');
    expect(rotuloDeColaboracion('CANCELADA', 'COLECTIVO')).toBe('Retirada');
    expect(rotuloDeColaboracion('FINALIZADA', 'COLABORADORA')).toBe('Dada de baja');
    expect(rotuloDeColaboracion('FINALIZADA', 'CIERRE_DEL_PROYECTO')).toBe(
      'Finalizó con el proyecto'
    );
  });

  test('CANCELADA por el cierre del proyecto es «Cerrada al finalizar el proyecto»', () => {
    expect(rotuloDeColaboracion('CANCELADA', 'CIERRE_DEL_PROYECTO')).toBe(
      'Cerrada al finalizar el proyecto'
    );
  });

  test('el resto de los estados lleva el rótulo de EstadoColaboracion', () => {
    for (const estado of ['PENDIENTE', 'ACEPTADA', 'RECHAZADA']) {
      expect(rotuloDeColaboracion(estado)).toBe(rotulo(EstadoColaboracion, estado));
    }
  });

  test('un estado desconocido o ausente no se muestra crudo', () => {
    expect(rotuloDeColaboracion('ARCHIVADA')).toBe(ROTULO_DESCONOCIDO);
    expect(rotuloDeColaboracion(undefined)).toBe(ROTULO_DESCONOCIDO);
    expect(rotuloDeColaboracion('constructor')).toBe(ROTULO_DESCONOCIDO);
  });
});

describe('opciones', () => {
  test('tiene la forma que espera un Select y un orden de lectura', () => {
    expect(opciones(EstadoProyecto)).toEqual([
      { valor: 'ACTIVO', rotulo: 'Activo' },
      { valor: 'PAUSADO', rotulo: 'Pausado' },
      { valor: 'FINALIZADO', rotulo: 'Finalizado' },
      { valor: 'CANCELADO', rotulo: 'Cancelado' },
    ]);
  });

  test('devuelve siempre la misma lista inmutable', () => {
    expect(opciones(Modalidad)).toBe(opciones(Modalidad));
    expect(Object.isFrozen(opciones(Modalidad))).toBe(true);
  });
});

describe('tono', () => {
  test('cada estado de colaboración tiene un tono pensado', () => {
    expect(tono(EstadoColaboracion, 'PENDIENTE')).toBe(Tono.ATENCION);
    expect(tono(EstadoColaboracion, 'ACEPTADA')).toBe(Tono.POSITIVO);
    expect(tono(EstadoColaboracion, 'RECHAZADA')).toBe(Tono.NEGATIVO);
    expect(tono(EstadoColaboracion, 'FINALIZADA')).toBe(Tono.INFORMATIVO);
    expect(tono(EstadoColaboracion, 'CANCELADA')).toBe(Tono.NEUTRO);
  });

  test('un valor desconocido es neutro', () => {
    expect(tono(EstadoProyecto, 'ARCHIVADO')).toBe(Tono.NEUTRO);
    expect(tono(EstadoProyecto, undefined)).toBe(Tono.NEUTRO);
    expect(tono(EstadoProyecto, 'constructor')).toBe(Tono.NEUTRO);
  });

  test('tonoDeColaboracion: el cierre del proyecto informa; el resto, como EstadoColaboracion', () => {
    expect(tonoDeColaboracion('CANCELADA', 'CIERRE_DEL_PROYECTO')).toBe(Tono.INFORMATIVO);
    expect(tonoDeColaboracion('FINALIZADA', 'CIERRE_DEL_PROYECTO')).toBe(Tono.INFORMATIVO);
    expect(tonoDeColaboracion('CANCELADA', 'COLABORADORA')).toBe(Tono.NEUTRO);
    expect(tonoDeColaboracion('CANCELADA', null)).toBe(Tono.NEUTRO);
    expect(tonoDeColaboracion('FINALIZADA', 'COLECTIVO')).toBe(Tono.INFORMATIVO);
    expect(tonoDeColaboracion('PENDIENTE')).toBe(Tono.ATENCION);
    expect(tonoDeColaboracion('ARCHIVADA')).toBe(Tono.NEUTRO);
  });

  test('los tonos son los cinco del StatusPill', () => {
    expect(Object.values(Tono).sort()).toEqual(
      ['atencion', 'informativo', 'negativo', 'neutro', 'positivo'].sort()
    );
  });
});
