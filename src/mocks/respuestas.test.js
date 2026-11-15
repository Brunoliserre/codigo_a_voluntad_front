import { describe, expect, test } from 'vitest';
import { ID } from './fixtures/index.js';
import { obtener, pedir } from './pedir.js';
import { entrarComo } from './sesion.js';

describe('URL base y sobre paginado', () => {
  test('una ruta relativa /api/... llega a los handlers en jsdom (MSW la resuelve contra el origen)', async () => {
    const { status, cuerpo } = await obtener('/api/healthcheck');

    expect(status).toBe(200);
    expect(cuerpo.status).toBe('ok');
    expect(globalThis.location.origin).toBe('http://localhost:3000');
  });

  test('un listado devuelve el sobre paginado único', async () => {
    const { status, cuerpo } = await obtener('/api/proyectos');

    expect(status).toBe(200);
    expect(Object.keys(cuerpo).sort()).toEqual(
      ['limite', 'pagina', 'resultados', 'total', 'totalPaginas'].sort()
    );
    expect(cuerpo.pagina).toBe(1);
    expect(cuerpo.limite).toBe(10);
    expect(cuerpo.total).toBe(8);
    expect(cuerpo.totalPaginas).toBe(1);
    expect(cuerpo.resultados).toHaveLength(8);
  });

  test.each(['/api/colaboradoras', `/api/colectivos/${ID.colectivo.comedor}/proyectos`])(
    '%s también viene en el sobre paginado',
    async (ruta) => {
      const { status, cuerpo } = await obtener(ruta);

      expect(status).toBe(200);
      expect(cuerpo).toMatchObject({ pagina: 1, limite: 10 });
      expect(Array.isArray(cuerpo.resultados)).toBe(true);
      expect(cuerpo.total).toBeGreaterThan(0);
    }
  );

  // Como origin/dev y las fichas: estos listados son un array, no el sobre (X-02 todavía no los cambia)
  test.each([
    ['/api/habilidades', 10],
    ['/api/colaboraciones', 8],
    ['/api/colectivos', 8],
  ])('%s responde un array sin paginar', async (ruta, cantidad) => {
    const { status, cuerpo } = await obtener(ruta);

    expect(status).toBe(200);
    expect(Array.isArray(cuerpo)).toBe(true);
    expect(cuerpo).toHaveLength(cantidad);
  });

  test('una habilidad creada con POST sale en el listado, aunque ya haya 10 (no queda fuera de una primera página)', async () => {
    entrarComo('admin');
    const alta = await pedir('POST', '/api/habilidades', {
      titulo: 'Rust',
      descripcion: 'Programación de sistemas',
    });
    const { cuerpo } = await obtener('/api/habilidades');

    expect(alta.status).toBe(201);
    expect(cuerpo.map((h) => h.id)).toContain(alta.cuerpo.id);
  });

  test('las postulaciones y la bandeja también son arrays', async () => {
    entrarComo('colectivo');
    const recibidas = await obtener(`/api/proyectos/${ID.proyecto.turnos}/postulaciones`);
    entrarComo('colaboradora');
    const propias = await obtener(`/api/colaboradoras/${ID.colaboradora.ana}/postulaciones`);
    const bandeja = await obtener(`/api/colaboradoras/${ID.colaboradora.ana}/mensajes`);

    expect(recibidas.cuerpo).toHaveLength(7);
    expect(propias.cuerpo.map((c) => c.id)).toEqual([
      ID.colaboracion.anaTurnosFrontend,
      ID.colaboracion.anaPortalFrontend,
      ID.colaboracion.anaMapaDatos,
    ]);
    expect(bandeja.cuerpo).toHaveLength(4);
  });

  test('pagina y limite recortan el resultado y calculan totalPaginas', async () => {
    const segunda = await obtener('/api/proyectos?pagina=2&limite=3');
    const ultima = await obtener('/api/proyectos?pagina=3&limite=3');
    const pasada = await obtener('/api/proyectos?pagina=4&limite=3');

    expect(segunda.cuerpo).toMatchObject({ pagina: 2, limite: 3, total: 8, totalPaginas: 3 });
    expect(segunda.cuerpo.resultados).toHaveLength(3);
    expect(ultima.cuerpo.resultados).toHaveLength(2);
    expect(pasada.cuerpo.resultados).toEqual([]);
  });

  test('un limite o una página inválidos responden 400 con codigo y detalle por campo', async () => {
    const { status, cuerpo } = await obtener('/api/proyectos?limite=500&pagina=0');

    expect(status).toBe(400);
    expect(cuerpo.codigo).toBe('DATOS_INVALIDOS');
    expect(cuerpo.errores.map((e) => e.campo).sort()).toEqual(['limite', 'pagina']);
  });

  test('un parámetro desconocido responde 400, como el backend', async () => {
    const { status, cuerpo } = await obtener('/api/proyectos?inventado=1');

    expect(status).toBe(400);
    expect(cuerpo.codigo).toBe('DATOS_INVALIDOS');
  });
});

describe('filtros de los listados', () => {
  test('estado filtra por el estado del proyecto', async () => {
    const { cuerpo } = await obtener('/api/proyectos?estado=FINALIZADO');

    expect(cuerpo.total).toBe(1);
    expect(cuerpo.resultados[0].id).toBe(ID.proyecto.portalCooperativas);
  });

  test('aceptaPostulaciones separa los que reciben postulaciones de los que no', async () => {
    const reciben = await obtener('/api/proyectos?aceptaPostulaciones=true');
    const noReciben = await obtener('/api/proyectos?aceptaPostulaciones=false');

    expect(reciben.cuerpo.resultados.every((p) => p.aceptaPostulaciones)).toBe(true);
    expect(noReciben.cuerpo.resultados.every((p) => !p.aceptaPostulaciones)).toBe(true);
    expect(reciben.cuerpo.total + noReciben.cuerpo.total).toBe(8);
    // La convocatoria vencida y la cerrada no reciben, aunque el proyecto esté ACTIVO
    const idsQueNoReciben = noReciben.cuerpo.resultados.map((p) => p.id);
    expect(idsQueNoReciben).toContain(ID.proyecto.donaciones);
    expect(idsQueNoReciben).toContain(ID.proyecto.catalogoBibliotecas);
  });

  test('habilidades filtra por los códigos requeridos en algún perfil; un código inexistente no coincide', async () => {
    const react = await obtener(
      `/api/proyectos?habilidades=${encodeURIComponent('["desarrollo_web_con_react"]')}`
    );
    const ninguno = await obtener(
      `/api/proyectos?habilidades=${encodeURIComponent('["no_existe"]')}`
    );

    expect(react.cuerpo.resultados.map((p) => p.id)).toContain(ID.proyecto.turnos);
    expect(react.cuerpo.resultados.map((p) => p.id)).not.toContain(ID.proyecto.calidadDelAgua);
    expect(ninguno.status).toBe(200);
    expect(ninguno.cuerpo.total).toBe(0);
  });

  test('q busca en el título y la descripción sin importar mayúsculas ni tildes', async () => {
    const { cuerpo } = await obtener('/api/proyectos?q=CATALOGO');

    // «Catálogo» está en el título de uno y en la descripción del otro
    expect(cuerpo.resultados.map((p) => p.id)).toEqual([
      ID.proyecto.catalogoBibliotecas,
      ID.proyecto.portalCooperativas,
    ]);
  });

  test('los proyectos de un colectivo aceptan los mismos filtros', async () => {
    const { cuerpo } = await obtener(
      `/api/colectivos/${ID.colectivo.comedor}/proyectos?estado=PAUSADO`
    );

    expect(cuerpo.total).toBe(0);
    expect(cuerpo.totalPaginas).toBe(0);
  });

  test('colaboradoras filtra por habilidades y por texto', async () => {
    const porHabilidad = await obtener(
      `/api/colaboradoras?habilidades=${encodeURIComponent('["desarrollo_movil"]')}`
    );
    const porTexto = await obtener('/api/colaboradoras?q=fernandez');

    expect(porHabilidad.cuerpo.resultados.map((c) => c.id)).toEqual([ID.colaboradora.marti]);
    expect(porTexto.cuerpo.resultados.map((c) => c.id)).toEqual([ID.colaboradora.lucia]);
  });
});

describe('errores con codigo', () => {
  test('un recurso que no existe responde 404 con codigo NO_ENCONTRADO', async () => {
    const { status, cuerpo } = await obtener(`/api/proyectos/${ID.inexistente}`);

    expect(status).toBe(404);
    expect(cuerpo).toMatchObject({ status: 'fail', codigo: 'NO_ENCONTRADO' });
    expect(typeof cuerpo.message).toBe('string');
    expect(typeof cuerpo.timestamp).toBe('string');
  });

  test('un id mal formado responde 400, no 404', async () => {
    const { status, cuerpo } = await obtener('/api/proyectos/no-es-un-id');

    expect(status).toBe(400);
    expect(cuerpo.codigo).toBe('DATOS_INVALIDOS');
  });

  test('una colaboración que no es participación responde 404, igual que una inexistente', async () => {
    const { status, cuerpo } = await obtener(
      `/api/colaboraciones/${ID.colaboracion.valentinaTurnosFrontend}`
    );

    expect(status).toBe(404);
    expect(cuerpo.codigo).toBe('NO_ENCONTRADO');
  });
});

describe('contrato final de los datos', () => {
  test('X-04: el proyecto trae el nombre y la ubicación del colectivo', async () => {
    const { cuerpo } = await obtener(`/api/proyectos/${ID.proyecto.turnos}`);

    expect(cuerpo.colectivoId).toBe(ID.colectivo.comedor);
    expect(cuerpo.colectivo).toMatchObject({
      id: ID.colectivo.comedor,
      nombre: 'Comedor Alegre',
      ubicacion: { provincia: { id: '02', nombre: 'Ciudad Autónoma de Buenos Aires' } },
    });
  });

  test('X-04: un colectivo de alcance nacional trae ubicacion null', async () => {
    const { cuerpo } = await obtener(`/api/proyectos/${ID.proyecto.catalogoBibliotecas}`);

    expect(cuerpo.colectivo.ubicacion).toBeNull();
  });

  test('D7: una colaboración anónima aceptada figura en el proyecto sin quién es', async () => {
    const { cuerpo } = await obtener(`/api/proyectos/${ID.proyecto.turnos}`);
    const anonima = cuerpo.colaboraciones.find((c) => c.id === ID.colaboracion.luciaTurnosBackend);

    expect(anonima).toMatchObject({ estado: 'ACEPTADA', anonima: true, colaboradora: null });
    expect(JSON.stringify(cuerpo)).not.toContain('Fernández');
  });

  test('el perfil público de una colaboradora no incluye el valor de sus medios de contacto', async () => {
    const { cuerpo } = await obtener(`/api/colaboradoras/${ID.colaboradora.ana}`);

    expect(cuerpo.mediosDeContacto).toEqual([{ tipo: 'EMAIL' }, { tipo: 'WHATSAPP' }]);
    expect(JSON.stringify(cuerpo)).not.toContain('ana@mail.com');
  });

  test('las provincias y las localidades salen como lista simple', async () => {
    const provincias = await obtener('/api/provincias');
    const localidades = await obtener('/api/provincias/14/localidades');
    const sinLocalidades = await obtener('/api/provincias/10/localidades');

    expect(provincias.cuerpo).toHaveLength(24);
    expect(localidades.cuerpo.map((l) => l.nombre)).toContain('Alta Gracia');
    expect(sinLocalidades.cuerpo).toEqual([]);
  });
});
