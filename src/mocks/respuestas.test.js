import { describe, expect, test } from 'vitest';
import { CodigoDeError } from '../lib/errores.js';
import { ERRORES } from './dominio.js';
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

  test.each([
    '/api/colaboradoras',
    '/api/colectivos',
    `/api/colectivos/${ID.colectivo.comedor}/proyectos`,
  ])('%s también viene en el sobre paginado', async (ruta) => {
    const { status, cuerpo } = await obtener(ruta);

    expect(status).toBe(200);
    expect(cuerpo).toMatchObject({ pagina: 1, limite: 10 });
    expect(Array.isArray(cuerpo.resultados)).toBe(true);
    expect(cuerpo.total).toBeGreaterThan(0);
  });

  // Como origin/main (39b0251): X-02 no paginó estos listados, que siguen siendo un array
  test.each([
    ['/api/habilidades', 10],
    ['/api/colaboraciones', 8],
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

  test('las postulaciones y la bandeja también vienen en el sobre paginado, con lo más nuevo primero', async () => {
    entrarComo('colectivo');
    const recibidas = await obtener(`/api/proyectos/${ID.proyecto.turnos}/postulaciones`);
    entrarComo('colaboradora');
    const propias = await obtener(`/api/colaboradoras/${ID.colaboradora.ana}/postulaciones`);
    const bandeja = await obtener(`/api/colaboradoras/${ID.colaboradora.ana}/mensajes`);

    expect(recibidas.cuerpo).toMatchObject({ pagina: 1, limite: 10, total: 7, totalPaginas: 1 });
    expect(recibidas.cuerpo.resultados).toHaveLength(7);
    expect(propias.cuerpo).toMatchObject({ pagina: 1, limite: 10, total: 3, totalPaginas: 1 });
    // El orden de alta es el de la tabla: la última postulación en llegar sale primera
    expect(propias.cuerpo.resultados.map((c) => c.id)).toEqual([
      ID.colaboracion.anaMapaDatos,
      ID.colaboracion.anaPortalFrontend,
      ID.colaboracion.anaTurnosFrontend,
    ]);
    expect(bandeja.cuerpo).toMatchObject({ pagina: 1, limite: 10, total: 4, totalPaginas: 1 });
    expect(bandeja.cuerpo.resultados).toHaveLength(4);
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

    // «Catálogo» está en el título de uno y en la descripción del otro. Sale el más nuevo primero
    expect(cuerpo.resultados.map((p) => p.id)).toEqual([
      ID.proyecto.portalCooperativas,
      ID.proyecto.catalogoBibliotecas,
    ]);
  });

  test('q busca en cada campo por separado: un texto que cruza el título y la descripción no coincide', async () => {
    const proyecto = (await obtener(`/api/proyectos/${ID.proyecto.turnos}`)).cuerpo;
    const cruzado = `${proyecto.titulo.slice(-6)} ${proyecto.descripcion.slice(0, 6)}`;
    const { cuerpo } = await obtener(`/api/proyectos?q=${encodeURIComponent(cruzado)}`);

    expect(cuerpo.total).toBe(0);
  });

  test('q solo iguala las tildes de las vocales y la ñ, como el backend: «cafe» no encuentra «café» con ç', async () => {
    entrarComo('admin');
    await pedir('POST', '/api/colaboradoras', { nickname: 'Muñoz Ñandú' });
    await pedir('POST', '/api/colaboradoras', { nickname: 'Façade' });
    const conEne = await obtener('/api/colaboradoras?q=munoz%20nandu');
    const conCedilla = await obtener('/api/colaboradoras?q=facade');

    expect(conEne.cuerpo.total).toBe(1);
    expect(conCedilla.cuerpo.total).toBe(0);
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

  test('colaboradoras filtra por aceptaMensajes como el backend: true, false o sin filtro', async () => {
    const todas = await obtener('/api/colaboradoras?limite=50');
    const aceptan = await obtener('/api/colaboradoras?aceptaMensajes=true&limite=50');
    const noAceptan = await obtener('/api/colaboradoras?aceptaMensajes=false&limite=50');

    expect(noAceptan.cuerpo.resultados.map((c) => c.id)).toEqual([ID.colaboradora.tomas]);
    expect(aceptan.cuerpo.resultados.every((c) => c.aceptaMensajesInternos)).toBe(true);
    expect(aceptan.cuerpo.total + noAceptan.cuerpo.total).toBe(todas.cuerpo.total);
  });

  test('aceptaMensajes se combina con el texto y el total cuenta con el filtro aplicado', async () => {
    const { cuerpo } = await obtener('/api/colaboradoras?aceptaMensajes=false&q=tomi&limite=1');
    const ninguna = await obtener('/api/colaboradoras?aceptaMensajes=true&q=tomi');

    expect(cuerpo).toMatchObject({ total: 1, totalPaginas: 1 });
    expect(ninguna.cuerpo.total).toBe(0);
  });

  test('un aceptaMensajes que no es true ni false responde 400 con su mensaje', async () => {
    const { status, cuerpo } = await obtener('/api/colaboradoras?aceptaMensajes=si');

    expect(status).toBe(400);
    expect(cuerpo.codigo).toBe('DATOS_INVALIDOS');
    expect(cuerpo.errores).toEqual([{ campo: 'aceptaMensajes', mensaje: 'Debe ser true o false' }]);
  });
});

describe('?provincia= en los proyectos (X-05): los de la provincia y los de alcance nacional', () => {
  const ids = (respuesta) => respuesta.cuerpo.resultados.map((p) => p.id).sort();

  test('GET /proyectos?provincia=14 trae el de Córdoba y el de alcance nacional, no los de otras provincias', async () => {
    const { status, cuerpo } = await obtener('/api/proyectos?provincia=14');

    expect(status).toBe(200);
    expect(cuerpo.total).toBe(2);
    expect(ids({ cuerpo })).toEqual(
      [ID.proyecto.mapaHuertas, ID.proyecto.catalogoBibliotecas].sort()
    );
  });

  test('una provincia que no existe no es un error: devuelve solo los de alcance nacional', async () => {
    const inexistente = await obtener('/api/proyectos?provincia=99');
    // El valor es cualquier cadena de dígitos, no hace falta que tenga 2
    const larga = await obtener('/api/proyectos?provincia=123456');

    expect(inexistente.status).toBe(200);
    expect(ids(inexistente)).toEqual([ID.proyecto.catalogoBibliotecas]);
    expect(ids(larga)).toEqual([ID.proyecto.catalogoBibliotecas]);
  });

  test('un valor que no son dígitos responde 400 con su mensaje', async () => {
    const { status, cuerpo } = await obtener('/api/proyectos?provincia=cordoba');

    expect(status).toBe(400);
    expect(cuerpo.errores).toEqual([
      { campo: 'provincia', mensaje: 'Debe ser un id de provincia válido' },
    ]);
  });

  test('se combina con los otros filtros y con la paginación', async () => {
    const { cuerpo } = await obtener('/api/proyectos?provincia=14&estado=ACTIVO&limite=1');

    expect(cuerpo).toMatchObject({ pagina: 1, limite: 1, total: 2, totalPaginas: 2 });
    expect(cuerpo.resultados).toHaveLength(1);
  });

  test('GET /colectivos/:id/proyectos también lo acepta, y incluye los de alcance nacional si el colectivo lo es', async () => {
    const delComedor = await obtener(
      `/api/colectivos/${ID.colectivo.comedor}/proyectos?provincia=14`
    );
    const delComedorEnSuProvincia = await obtener(
      `/api/colectivos/${ID.colectivo.comedor}/proyectos?provincia=02`
    );
    const nacional = await obtener(
      `/api/colectivos/${ID.colectivo.bibliotecas}/proyectos?provincia=14`
    );

    expect(delComedor.cuerpo.total).toBe(0);
    expect(ids(delComedorEnSuProvincia)).toEqual([ID.proyecto.turnos]);
    expect(ids(nacional)).toEqual([ID.proyecto.catalogoBibliotecas]);
  });

  test('el id de la URL y la query se validan antes de buscar el colectivo: un orden inválido sobre un colectivo inexistente es 400', async () => {
    const invalido = await obtener(`/api/colectivos/${ID.inexistente}/proyectos?orden=x`);
    const inexistente = await obtener(`/api/colectivos/${ID.inexistente}/proyectos`);

    expect(invalido.status).toBe(400);
    expect(inexistente.status).toBe(404);
  });
});

describe('colectivos paginados (X-02)', () => {
  test('GET /colectivos trae el sobre con q, pagina, limite y orden', async () => {
    const { cuerpo } = await obtener('/api/colectivos?limite=3&pagina=3');
    const buscado = await obtener('/api/colectivos?q=BIBLIOTECAS');

    expect(cuerpo).toMatchObject({ pagina: 3, limite: 3, total: 8, totalPaginas: 3 });
    expect(cuerpo.resultados).toHaveLength(2);
    expect(buscado.cuerpo.resultados.map((c) => c.id)).toEqual([ID.colectivo.bibliotecas]);
  });
});

describe('postulaciones propias y recibidas (X-02): paginación y query estricta', () => {
  test('aceptan pagina, limite y orden, y pagina el total', async () => {
    entrarComo('colectivo');
    const { cuerpo } = await obtener(
      `/api/proyectos/${ID.proyecto.turnos}/postulaciones?limite=3&pagina=3&orden=antiguos`
    );

    expect(cuerpo).toMatchObject({ pagina: 3, limite: 3, total: 7, totalPaginas: 3 });
    expect(cuerpo.resultados.map((c) => c.id)).toEqual([ID.colaboracion.sinContactoTurnosDiseno]);
  });

  test('no filtran por estado ni por perfil: un parámetro desconocido responde 400', async () => {
    entrarComo('colectivo');
    const porEstado = await obtener(
      `/api/proyectos/${ID.proyecto.turnos}/postulaciones?estado=PENDIENTE`
    );
    entrarComo('colaboradora');
    const propias = await obtener(
      `/api/colaboradoras/${ID.colaboradora.ana}/postulaciones?estado=PENDIENTE`
    );

    expect(porEstado.status).toBe(400);
    expect(propias.status).toBe(400);
  });

  test('un limite de más de 50 responde 400 con el mensaje del backend', async () => {
    entrarComo('colaboradora');
    const { cuerpo } = await obtener(
      `/api/colaboradoras/${ID.colaboradora.ana}/postulaciones?limite=51`
    );

    expect(cuerpo.errores).toEqual([{ campo: 'limite', mensaje: 'No puede ser más de 50' }]);
  });
});

describe('mensajes de validación del backend (comunes.schema.js)', () => {
  const errores = (respuesta) => respuesta.cuerpo.errores;

  test('un campo ausente es «Es obligatorio» y uno de otro tipo, «Debe ser un texto»', async () => {
    entrarComo('admin');
    const ausente = await pedir('POST', '/api/habilidades', { descripcion: 'x' });
    const otroTipo = await pedir('POST', '/api/habilidades', { titulo: 5, descripcion: 'x' });
    const vacio = await pedir('POST', '/api/habilidades', { titulo: ' ', descripcion: 'x' });

    expect(errores(ausente)).toEqual([{ campo: 'titulo', mensaje: 'Es obligatorio' }]);
    expect(errores(otroTipo)).toEqual([{ campo: 'titulo', mensaje: 'Debe ser un texto' }]);
    expect(errores(vacio)).toEqual([{ campo: 'titulo', mensaje: 'No puede estar vacío' }]);
    expect(ausente.cuerpo.message).toBe("Error en el campo 'titulo': Es obligatorio");
  });

  test('un enum dice cuáles valen; un número de la query que no es número, «Debe ser un número»', async () => {
    const estado = await obtener('/api/proyectos?estado=ARCHIVADO');
    const pagina = await obtener('/api/proyectos?pagina=abc');

    expect(errores(estado)).toEqual([
      { campo: 'estado', mensaje: 'Debe ser uno de: FINALIZADO, ACTIVO, PAUSADO, CANCELADO' },
    ]);
    expect(errores(pagina)).toEqual([{ campo: 'pagina', mensaje: 'Debe ser un número' }]);
  });

  test('un código de habilidad se arma solo con minúsculas y guiones bajos, sin quitar tildes ni símbolos (crearHabilidad)', async () => {
    entrarComo('admin');
    const alta = await pedir('POST', '/api/habilidades', {
      titulo: 'Diseño (UX)',
      descripcion: 'Diseño de experiencia',
    });
    const conEspacios = await pedir('POST', '/api/habilidades', {
      titulo: 'Desarrollo  Web Vue',
      descripcion: 'Vue',
    });

    expect(alta.cuerpo.codigo).toBe('diseño_(ux)');
    expect(conEspacios.cuerpo.codigo).toBe('desarrollo_web_vue');
  });

  test('GET /provincias/:id/localidades: un id mal formado trae errores[] y un id que no existe, su 404', async () => {
    const malFormado = await obtener('/api/provincias/1/localidades');
    const inexistente = await obtener('/api/provincias/99/localidades');

    expect(malFormado.status).toBe(400);
    expect(malFormado.cuerpo.errores).toEqual([
      { campo: 'id', mensaje: 'Debe ser un id de provincia de 2 dígitos' },
    ]);
    expect(malFormado.cuerpo.message).toBe(
      "Error en el campo 'id': Debe ser un id de provincia de 2 dígitos"
    );
    expect(inexistente).toMatchObject({
      status: 404,
      cuerpo: { codigo: 'NO_ENCONTRADO', message: 'No existe la provincia 99' },
    });
  });
});

describe('errores con codigo', () => {
  test('los códigos de los mocks son los mismos que los del front (src/lib/errores.js): 32, PROYECTO_MODIFICADO incluido', () => {
    expect(Object.keys(ERRORES).sort()).toEqual(Object.keys(CodigoDeError).sort());
    expect(Object.keys(ERRORES)).toHaveLength(32);
    expect(ERRORES.PROYECTO_MODIFICADO.status).toBe(409);
  });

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
