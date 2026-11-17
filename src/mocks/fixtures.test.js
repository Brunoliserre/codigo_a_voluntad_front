import { describe, expect, test } from 'vitest';
import {
  EstadoColaboracion,
  EstadoProyecto,
  Modalidad,
  OrigenBaja,
  Rol,
  TipoColectivo,
  UnidadCompromiso,
} from './dominio.js';
import {
  ID,
  colaboraciones,
  colaboradoras,
  colectivos,
  habilidades,
  mensajes,
  proyectos,
  usuarios,
} from './fixtures/index.js';
import { handlers } from './handlers/index.js';

const valores = (constantes) => Object.values(constantes);
const ids = (lista) => lista.map((fila) => fila.id);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('un solo juego de fixtures', () => {
  test('todos los ids son UUID v4 y no se repiten', () => {
    const todos = [
      ...ids(colectivos),
      ...ids(proyectos),
      ...proyectos.flatMap((p) => [...ids(p.perfiles), ...ids(p.logros)]),
      ...ids(colaboradoras),
      ...ids(colaboraciones),
      ...ids(habilidades),
      ...ids(mensajes),
      ...ids(usuarios),
    ];

    expect(todos.every((id) => UUID.test(id))).toBe(true);
    expect(new Set(todos).size).toBe(todos.length);
  });

  test('las referencias entre fixtures apuntan a algo que existe', () => {
    const perfiles = proyectos.flatMap((p) => p.perfiles);
    for (const p of proyectos) expect(ids(colectivos)).toContain(p.colectivoId);
    for (const perfil of perfiles) {
      for (const h of [...perfil.habilidadesRequeridasIds, ...perfil.habilidadesOpcionalesIds]) {
        expect(ids(habilidades)).toContain(h);
      }
    }
    for (const c of colaboraciones) {
      const proyecto = proyectos.find((p) => p.id === c.proyectoId);
      expect(ids(proyecto.perfiles)).toContain(c.perfilId);
      expect(ids(colaboradoras)).toContain(c.colaboradoraId);
    }
    for (const m of mensajes) {
      expect(ids(colaboradoras)).toContain(m.colaboradoraId);
      expect(ids(colectivos)).toContain(m.colectivoId);
      expect(ids(proyectos)).toContain(m.proyectoId);
    }
    for (const c of colaboradoras)
      for (const h of c.habilidadIds) expect(ids(habilidades)).toContain(h);
    for (const u of usuarios) {
      if (u.colectivoId) expect(ids(colectivos)).toContain(u.colectivoId);
      if (u.colaboradoraId) expect(ids(colaboradoras)).toContain(u.colaboradoraId);
    }
  });

  test('los enums usan solo valores del backend', () => {
    const perfiles = proyectos.flatMap((p) => p.perfiles);

    for (const c of colectivos) expect(valores(TipoColectivo)).toContain(c.tipoColectivo);
    for (const p of proyectos) expect(valores(EstadoProyecto)).toContain(p.estado);
    for (const c of colaboraciones) expect(valores(EstadoColaboracion)).toContain(c.estado);
    for (const c of colaboraciones.filter((x) => x.bajaPor)) {
      expect(valores(OrigenBaja)).toContain(c.bajaPor);
    }
    for (const p of perfiles) {
      expect(valores(UnidadCompromiso)).toContain(p.compromiso.unidad);
      for (const m of p.modalidades) expect(valores(Modalidad)).toContain(m);
    }
    for (const u of usuarios) expect(valores(Rol)).toContain(u.rol);
  });
});

describe('cobertura de situaciones', () => {
  test('hay proyectos en todos los estados y perfiles con la búsqueda abierta, cerrada y vencida', () => {
    expect(new Set(proyectos.map((p) => p.estado))).toEqual(new Set(valores(EstadoProyecto)));
    const perfiles = proyectos
      .filter((p) => p.estado === EstadoProyecto.ACTIVO)
      .flatMap((p) => p.perfiles);
    expect(perfiles.some((p) => p.busquedaAbierta && p.busquedaHasta === null)).toBe(true);
    expect(perfiles.some((p) => p.busquedaAbierta && new Date(p.busquedaHasta) > new Date())).toBe(
      true
    );
    expect(perfiles.some((p) => !p.busquedaAbierta)).toBe(true);
    expect(perfiles.some((p) => p.busquedaAbierta && new Date(p.busquedaHasta) < new Date())).toBe(
      true
    );
  });

  test('hay colaboraciones en todos los estados, anónimas aceptadas y una baja por cada origen', () => {
    expect(new Set(colaboraciones.map((c) => c.estado))).toEqual(
      new Set(valores(EstadoColaboracion))
    );
    expect(colaboraciones.some((c) => c.anonima && c.estado === EstadoColaboracion.ACEPTADA)).toBe(
      true
    );
    expect(colaboraciones.some((c) => c.anonima && c.estado === EstadoColaboracion.PENDIENTE)).toBe(
      true
    );
    expect(new Set(colaboraciones.map((c) => c.bajaPor).filter(Boolean))).toEqual(
      new Set(valores(OrigenBaja))
    );
  });

  test('hay perfiles con cupo libre, con cupo lleno y sin cupo', () => {
    const ocupados = (perfilId) =>
      colaboraciones.filter(
        (c) => c.perfilId === perfilId && c.estado === EstadoColaboracion.ACEPTADA
      ).length;
    const perfiles = proyectos.flatMap((p) => p.perfiles);

    expect(perfiles.some((p) => p.cupo !== null && ocupados(p.id) < p.cupo)).toBe(true);
    expect(perfiles.some((p) => p.cupo !== null && ocupados(p.id) >= p.cupo)).toBe(true);
    expect(perfiles.some((p) => p.cupo === null)).toBe(true);
  });

  test('hay proyectos con y sin logros, y colectivos de varias provincias y uno nacional', () => {
    expect(proyectos.some((p) => p.logros.length > 0)).toBe(true);
    expect(proyectos.some((p) => p.logros.length === 0)).toBe(true);
    expect(colectivos.some((c) => c.ubicacion === null)).toBe(true);
    const provincias = new Set(
      colectivos.filter((c) => c.ubicacion).map((c) => c.ubicacion.provincia.nombre)
    );
    expect(provincias.size).toBeGreaterThanOrEqual(5);
  });

  test('hay mensajes leídos y sin leer, y un usuario de cada rol', () => {
    expect(mensajes.some((m) => m.leido)).toBe(true);
    expect(mensajes.some((m) => !m.leido)).toBe(true);
    expect(new Set(usuarios.map((u) => u.rol))).toEqual(new Set(valores(Rol)));
  });

  test('los ids con nombre de ID existen en los fixtures', () => {
    expect(ids(proyectos)).toEqual(expect.arrayContaining(Object.values(ID.proyecto)));
    expect(ids(colectivos)).toEqual(expect.arrayContaining(Object.values(ID.colectivo)));
    expect(ids(colaboradoras)).toEqual(expect.arrayContaining(Object.values(ID.colaboradora)));
    expect(ids(colaboraciones)).toEqual(expect.arrayContaining(Object.values(ID.colaboracion)));
    expect(ids(mensajes)).toEqual(expect.arrayContaining(Object.values(ID.mensaje)));
  });
});

describe('handlers de base', () => {
  test('cubren todos los endpoints de src/routes/ del backend (método y ruta)', () => {
    const rutas = handlers.map((h) => `${h.info.method} ${h.info.path}`);

    expect(rutas.sort()).toEqual(
      [
        'GET /api/healthcheck',
        'GET /api/cifras',
        'POST /api/auth/registro',
        'GET /api/auth/email-disponible',
        'POST /api/auth/login',
        'GET /api/auth/yo',
        'POST /api/auth/logout',
        'GET /api/colectivos',
        'POST /api/colectivos',
        'GET /api/colectivos/:id',
        'PATCH /api/colectivos/:id',
        'GET /api/colectivos/:id/proyectos',
        'GET /api/colaboradoras',
        'POST /api/colaboradoras',
        'GET /api/colaboradoras/:id',
        'PATCH /api/colaboradoras/:id',
        'GET /api/colaboradoras/:id/contacto',
        'GET /api/colaboradoras/:id/postulaciones',
        'PATCH /api/colaboradoras/:id/postulaciones/:postulacionId',
        'GET /api/colaboradoras/:id/mensajes',
        'POST /api/colaboradoras/:id/mensajes',
        'GET /api/colaboradoras/:id/mensajes/no-leidos',
        'PATCH /api/colaboradoras/:id/mensajes/:mensajeId',
        'GET /api/habilidades',
        'POST /api/habilidades',
        'GET /api/habilidades/:id',
        'PATCH /api/habilidades/:id',
        'GET /api/proyectos',
        'POST /api/proyectos',
        'GET /api/proyectos/:id',
        'PATCH /api/proyectos/:id',
        'GET /api/proyectos/:id/perfiles',
        'POST /api/proyectos/:id/perfiles',
        'GET /api/proyectos/:id/perfiles/:perfilId',
        'PATCH /api/proyectos/:id/perfiles/:perfilId',
        'DELETE /api/proyectos/:id/perfiles/:perfilId',
        'GET /api/proyectos/:id/logros',
        'POST /api/proyectos/:id/logros',
        'GET /api/proyectos/:id/logros/:logroId',
        'PATCH /api/proyectos/:id/logros/:logroId',
        'DELETE /api/proyectos/:id/logros/:logroId',
        'GET /api/proyectos/:id/postulaciones',
        'POST /api/proyectos/:id/postulaciones',
        'PATCH /api/proyectos/:id/postulaciones/:postulacionId',
        'GET /api/colaboraciones',
        'GET /api/colaboraciones/:id',
        'GET /api/provincias',
        'GET /api/provincias/:id/localidades',
      ].sort()
    );
  });
});
