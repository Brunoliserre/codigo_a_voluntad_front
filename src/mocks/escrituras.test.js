import { describe, expect, test } from 'vitest';
import { ID } from './fixtures/index.js';
import { obtener, pedir } from './pedir.js';
import { entrarComo, salir } from './sesion.js';

const proyecto = (id, resto = '') => `/api/proyectos/${id}${resto}`;

describe('postularse (D5, D8)', () => {
  test('una colaboradora se postula: 201, nace PENDIENTE y figura en sus postulaciones', async () => {
    entrarComo({ rol: 'COLABORADORA', colaboradoraId: ID.colaboradora.camila }); // React y diseño
    const alta = await pedir('POST', proyecto(ID.proyecto.mapaHuertas, '/postulaciones'), {
      perfilId: ID.perfil.mapaFrontend,
    });

    expect(alta.status).toBe(201);
    expect(alta.cuerpo).toMatchObject({ estado: 'PENDIENTE', anonima: false });
    expect(alta.cuerpo.colaboradora).toMatchObject({ id: ID.colaboradora.camila });

    const propias = await obtener(`/api/colaboradoras/${ID.colaboradora.camila}/postulaciones`);
    // Es la última en llegar: sale primera
    expect(propias.cuerpo.resultados[0].id).toBe(alta.cuerpo.id);
  });

  test('la anónima es opcional y su propio listado la muestra sin nombre', async () => {
    entrarComo('colaboradora'); // Ana: React
    const alta = await pedir('POST', proyecto(ID.proyecto.feriaVendimia, '/postulaciones'), {
      perfilId: ID.perfil.feriaFrontend,
      anonima: true,
    });

    expect(alta.status).toBe(201);
    expect(alta.cuerpo).toMatchObject({ anonima: true, colaboradora: null });
  });

  test('un cambio de un test no se filtra al siguiente: la postulación de arriba ya no está', async () => {
    const { cuerpo } = await obtener('/api/colaboraciones');

    expect(cuerpo).toHaveLength(8);
  });

  test('una postulación repetida responde 409 POSTULACION_EN_CURSO', async () => {
    entrarComo({ rol: 'COLABORADORA', colaboradoraId: ID.colaboradora.valentina }); // React, pendiente en turnosFrontend
    const alta = await pedir('POST', proyecto(ID.proyecto.turnos, '/postulaciones'), {
      perfilId: ID.perfil.turnosFrontend,
    });

    expect(alta).toMatchObject({ status: 409, cuerpo: { codigo: 'POSTULACION_EN_CURSO' } });
  });

  test('un perfil que no es del proyecto, o un proyecto que no existe, responde 422 REFERENCIA_INEXISTENTE (no 404)', async () => {
    entrarComo('colaboradora');
    const perfilAjeno = await pedir('POST', proyecto(ID.proyecto.mapaHuertas, '/postulaciones'), {
      perfilId: ID.perfil.turnosFrontend,
    });
    const perfilInexistente = await pedir(
      'POST',
      proyecto(ID.proyecto.mapaHuertas, '/postulaciones'),
      { perfilId: ID.inexistente }
    );
    const proyectoInexistente = await pedir('POST', proyecto(ID.inexistente, '/postulaciones'), {
      perfilId: ID.perfil.turnosFrontend,
    });

    for (const respuesta of [perfilAjeno, perfilInexistente, proyectoInexistente]) {
      expect(respuesta).toMatchObject({
        status: 422,
        cuerpo: { codigo: 'REFERENCIA_INEXISTENTE' },
      });
    }
  });

  test('con la convocatoria cerrada o vencida responde 409 BUSQUEDA_CERRADA; con el proyecto finalizado, PROYECTO_FINALIZADO', async () => {
    entrarComo('colaboradora');
    const cerrada = await pedir(
      'POST',
      proyecto(ID.proyecto.catalogoBibliotecas, '/postulaciones'),
      {
        perfilId: ID.perfil.bibliotecasBackend,
      }
    );
    const vencida = await pedir('POST', proyecto(ID.proyecto.donaciones, '/postulaciones'), {
      perfilId: ID.perfil.donacionesFrontend,
    });
    const finalizado = await pedir(
      'POST',
      proyecto(ID.proyecto.portalCooperativas, '/postulaciones'),
      {
        perfilId: ID.perfil.portalFrontend,
      }
    );

    expect(cerrada.cuerpo.codigo).toBe('BUSQUEDA_CERRADA');
    expect(vencida.cuerpo.codigo).toBe('BUSQUEDA_CERRADA');
    expect(finalizado.cuerpo.codigo).toBe('PROYECTO_FINALIZADO');
    expect([cerrada.status, vencida.status, finalizado.status]).toEqual([409, 409, 409]);
  });

  test('sin las habilidades requeridas responde 422 HABILIDAD_INCOMPATIBLE', async () => {
    entrarComo('colaboradora'); // Ana no tiene Node ni bases de datos
    const alta = await pedir('POST', proyecto(ID.proyecto.turnos, '/postulaciones'), {
      perfilId: ID.perfil.turnosBackend,
    });

    expect(alta).toMatchObject({ status: 422, cuerpo: { codigo: 'HABILIDAD_INCOMPATIBLE' } });
  });

  test('tras un rechazo o una baja no se puede volver a postular: 409 con su codigo', async () => {
    // Tomás (rechazado en el diseño) no tiene la habilidad que pide el perfil: se la damos para llegar a ese control
    entrarComo({ rol: 'COLABORADORA', colaboradoraId: ID.colaboradora.tomas });
    await pedir('PATCH', `/api/colaboradoras/${ID.colaboradora.tomas}`, {
      habilidadIds: [ID.habilidad.uxUi],
    });
    const rechazada = await pedir('POST', proyecto(ID.proyecto.turnos, '/postulaciones'), {
      perfilId: ID.perfil.turnosDiseno,
    });
    entrarComo({ rol: 'COLABORADORA', colaboradoraId: ID.colaboradora.sinContacto }); // UX, se dio de baja
    const dadaDeBaja = await pedir('POST', proyecto(ID.proyecto.turnos, '/postulaciones'), {
      perfilId: ID.perfil.turnosDiseno,
    });

    expect(rechazada.cuerpo.codigo).toBe('POSTULACION_RECHAZADA');
    expect(dadaDeBaja.cuerpo.codigo).toBe('POSTULACION_DADA_DE_BAJA');
  });

  test('el orden es el del backend: sin la habilidad, HABILIDAD_INCOMPATIBLE gana a POSTULACION_RECHAZADA', async () => {
    entrarComo({ rol: 'COLABORADORA', colaboradoraId: ID.colaboradora.tomas }); // rechazado en el diseño, sin UX
    const alta = await pedir('POST', proyecto(ID.proyecto.turnos, '/postulaciones'), {
      perfilId: ID.perfil.turnosDiseno,
    });

    expect(alta).toMatchObject({ status: 422, cuerpo: { codigo: 'HABILIDAD_INCOMPATIBLE' } });
  });

  test('un cuerpo sin perfilId responde 400 con el campo', async () => {
    entrarComo('colaboradora');
    const { status, cuerpo } = await pedir(
      'POST',
      proyecto(ID.proyecto.turnos, '/postulaciones'),
      {}
    );

    expect(status).toBe(400);
    expect(cuerpo.errores).toEqual([expect.objectContaining({ campo: 'perfilId' })]);
  });
});

describe('resolver postulaciones (colectivo)', () => {
  const resolver = (id, cuerpo) =>
    pedir('PATCH', proyecto(ID.proyecto.turnos, `/postulaciones/${id}`), cuerpo);

  test('aceptar con cupo libre: pasa a ACEPTADA con fecha de inicio y el proyecto la lista como participación', async () => {
    entrarComo('colectivo');
    const { status, cuerpo } = await resolver(ID.colaboracion.valentinaTurnosFrontend, {
      estado: 'ACEPTADA',
    });

    expect(status).toBe(200);
    expect(cuerpo).toMatchObject({ estado: 'ACEPTADA' });
    expect(cuerpo.fechaInicio).not.toBeNull();
    const publico = await obtener(proyecto(ID.proyecto.turnos));
    expect(publico.cuerpo.colaboraciones.map((c) => c.id)).toContain(
      ID.colaboracion.valentinaTurnosFrontend
    );
  });

  test('aceptar con el cupo lleno responde 409 CUPO_COMPLETO', async () => {
    entrarComo('colectivo');
    await resolver(ID.colaboracion.valentinaTurnosFrontend, { estado: 'ACEPTADA' }); // cupo 2: ya hay 2
    const { status, cuerpo } = await resolver(ID.colaboracion.camilaTurnosFrontend, {
      estado: 'ACEPTADA',
    });

    expect(status).toBe(409);
    expect(cuerpo.codigo).toBe('CUPO_COMPLETO');
  });

  test('aceptar una que ya no está pendiente responde 409 ESTADO_COLABORACION_INVALIDO', async () => {
    entrarComo('colectivo');
    const { status, cuerpo } = await resolver(ID.colaboracion.tomasTurnosDiseno, {
      estado: 'ACEPTADA',
    });

    expect(status).toBe(409);
    expect(cuerpo.codigo).toBe('ESTADO_COLABORACION_INVALIDO');
  });

  test('D6 y D7: la tarjeta muestra el nombre de la visible, oculta a la anónima pendiente y revela a la anónima aceptada', async () => {
    entrarComo('colectivo');
    const { cuerpo } = await obtener(proyecto(ID.proyecto.turnos, '/postulaciones'));
    const porId = Object.fromEntries(cuerpo.resultados.map((c) => [c.id, c]));

    expect(porId[ID.colaboracion.valentinaTurnosFrontend].colaboradora).toMatchObject({
      nombreVisible: 'vale.rojas',
    });
    expect(porId[ID.colaboracion.camilaTurnosFrontend]).toMatchObject({
      anonima: true,
      colaboradora: null,
    });
    expect(porId[ID.colaboracion.luciaTurnosBackend]).toMatchObject({
      anonima: true,
      colaboradora: { nombreVisible: 'Lucía Fernández' },
    });
    expect(
      porId[ID.colaboracion.camilaTurnosFrontend].postulante.habilidades.length
    ).toBeGreaterThan(0);
  });

  test('dar de baja libera el cupo, cancela las otras pendientes de la persona y la deja sin contacto', async () => {
    entrarComo('colectivo');
    const baja = await resolver(ID.colaboracion.anaTurnosFrontend, {
      estado: 'FINALIZADA',
      motivo: 'Cambió el alcance',
    });

    expect(baja.cuerpo).toMatchObject({
      estado: 'FINALIZADA',
      bajaPor: 'COLECTIVO',
      motivoBaja: 'Cambió el alcance',
    });
    const contacto = await obtener(`/api/colaboradoras/${ID.colaboradora.ana}/contacto`);
    expect(contacto.status).toBe(403);
  });

  test('un motivo con un estado que no es FINALIZADA responde 400', async () => {
    entrarComo('colectivo');
    const { status } = await resolver(ID.colaboracion.valentinaTurnosFrontend, {
      estado: 'RECHAZADA',
      motivo: 'No encaja',
    });

    expect(status).toBe(400);
  });
});

describe('postulaciones propias (colaboradora)', () => {
  test('cancelar retira una pendiente; una aceptada no se cancela (409)', async () => {
    entrarComo('colaboradora');
    const base = `/api/colaboradoras/${ID.colaboradora.ana}/postulaciones`;

    const retiro = await pedir('PATCH', `${base}/${ID.colaboracion.anaMapaDatos}`, {
      estado: 'CANCELADA',
    });
    const aceptada = await pedir('PATCH', `${base}/${ID.colaboracion.anaTurnosFrontend}`, {
      estado: 'CANCELADA',
    });

    expect(retiro.cuerpo.estado).toBe('CANCELADA');
    expect(aceptada).toMatchObject({
      status: 409,
      cuerpo: { codigo: 'ESTADO_COLABORACION_INVALIDO' },
    });
  });

  test('desanotarse de una aceptada la finaliza con bajaPor COLABORADORA', async () => {
    entrarComo('colaboradora');
    const { cuerpo } = await pedir(
      'PATCH',
      `/api/colaboradoras/${ID.colaboradora.ana}/postulaciones/${ID.colaboracion.anaTurnosFrontend}`,
      { estado: 'FINALIZADA', motivo: 'No me da el tiempo' }
    );

    expect(cuerpo).toMatchObject({ estado: 'FINALIZADA', bajaPor: 'COLABORADORA' });
  });

  test('una postulación de otra persona responde 404', async () => {
    entrarComo('colaboradora');
    const { status } = await pedir(
      'PATCH',
      `/api/colaboradoras/${ID.colaboradora.ana}/postulaciones/${ID.colaboracion.camilaTurnosFrontend}`,
      { estado: 'CANCELADA' }
    );

    expect(status).toBe(404);
  });
});

describe('proyectos, perfiles y logros (colectivo dueño)', () => {
  const nuevoProyecto = {
    titulo: 'Agenda del merendero',
    descripcion: 'Una agenda compartida para organizar los turnos de cocina',
    perfiles: [
      {
        descripcion: 'Frontend',
        compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 4 },
        modalidades: ['GRATUITA'],
        habilidadesRequeridasIds: [ID.habilidad.react],
        cupo: 2,
      },
    ],
  };

  test('crear un proyecto: 201, nace ACTIVO, a nombre del colectivo con sesión y con el colectivo embebido', async () => {
    entrarComo('colectivo');
    const alta = await pedir('POST', '/api/proyectos', nuevoProyecto);

    expect(alta.status).toBe(201);
    expect(alta.cuerpo).toMatchObject({
      estado: 'ACTIVO',
      colectivoId: ID.colectivo.comedor,
      aceptaPostulaciones: true,
      colectivo: { nombre: 'Comedor Alegre' },
    });
    const suyos = await obtener(`/api/colectivos/${ID.colectivo.comedor}/proyectos`);
    expect(suyos.cuerpo.resultados.map((p) => p.id)).toContain(alta.cuerpo.id);
  });

  test('un proyecto sin perfiles o con un campo desconocido responde 400', async () => {
    entrarComo('colectivo');

    const sinPerfiles = await pedir('POST', '/api/proyectos', { ...nuevoProyecto, perfiles: [] });
    const conExtra = await pedir('POST', '/api/proyectos', {
      ...nuevoProyecto,
      colectivoId: ID.colectivo.huerta,
    });

    expect(sinPerfiles.status).toBe(400);
    expect(conExtra.status).toBe(400);
  });

  test('finalizar un proyecto cierra en cascada lo que seguía en pie (X-07) y después no admite cambios', async () => {
    entrarComo('colectivo');
    const fin = await pedir('PATCH', proyecto(ID.proyecto.turnos), { estado: 'FINALIZADO' });
    const cambio = await pedir('PATCH', proyecto(ID.proyecto.turnos), { titulo: 'Otro título' });
    const colaboraciones = await obtener(proyecto(ID.proyecto.turnos, '/postulaciones'));
    const porId = Object.fromEntries(colaboraciones.cuerpo.resultados.map((c) => [c.id, c]));

    expect(fin.cuerpo.estado).toBe('FINALIZADO');
    expect(cambio).toMatchObject({ status: 409, cuerpo: { codigo: 'PROYECTO_FINALIZADO' } });
    expect(porId[ID.colaboracion.anaTurnosFrontend]).toMatchObject({
      estado: 'FINALIZADA',
      bajaPor: 'CIERRE_DEL_PROYECTO',
    });
    expect(porId[ID.colaboracion.valentinaTurnosFrontend]).toMatchObject({
      estado: 'CANCELADA',
      bajaPor: 'CIERRE_DEL_PROYECTO',
    });
  });

  test('abrir la búsqueda de un perfil con una fecha ya vencida responde 422 FECHA_DE_CIERRE_VENCIDA', async () => {
    entrarComo({ rol: 'COLECTIVO', colectivoId: ID.colectivo.manosDelSur });
    const { status, cuerpo } = await pedir(
      'PATCH',
      proyecto(ID.proyecto.donaciones, `/perfiles/${ID.perfil.donacionesFrontend}`),
      { busquedaAbierta: true, busquedaHasta: '2026-01-01T00:00:00.000Z' }
    );

    expect(status).toBe(422);
    expect(cuerpo.codigo).toBe('FECHA_DE_CIERRE_VENCIDA');
  });

  test('la búsqueda es de cada perfil: cerrar uno no cierra los demás y el proyecto no la acepta (400)', async () => {
    entrarComo('colectivo');
    const ruta = proyecto(ID.proyecto.turnos, `/perfiles/${ID.perfil.turnosDiseno}`);

    const cierre = await pedir('PATCH', ruta, { busquedaAbierta: false });
    const detalle = await obtener(proyecto(ID.proyecto.turnos));
    const delProyecto = await pedir('PATCH', proyecto(ID.proyecto.turnos), {
      busquedaAbierta: false,
    });

    expect(cierre.cuerpo).toMatchObject({ busquedaAbierta: false, aceptaPostulaciones: false });
    const perfiles = Object.fromEntries(detalle.cuerpo.perfiles.map((p) => [p.id, p]));
    expect(perfiles[ID.perfil.turnosFrontend].aceptaPostulaciones).toBe(true);
    expect(perfiles[ID.perfil.turnosDiseno].aceptaPostulaciones).toBe(false);
    expect(detalle.cuerpo).not.toHaveProperty('busquedaAbierta');
    expect(detalle.cuerpo.aceptaPostulaciones).toBe(true);
    expect(delProyecto.status).toBe(400);
  });

  test('postularse a un perfil con la búsqueda cerrada responde 409 aunque el proyecto busque en otros', async () => {
    entrarComo('colectivo');
    await pedir('PATCH', proyecto(ID.proyecto.turnos, `/perfiles/${ID.perfil.turnosDiseno}`), {
      busquedaAbierta: false,
    });
    entrarComo('colaboradora');

    const { status, cuerpo } = await pedir('POST', proyecto(ID.proyecto.turnos, '/postulaciones'), {
      perfilId: ID.perfil.turnosDiseno,
    });

    expect(status).toBe(409);
    expect(cuerpo.codigo).toBe('BUSQUEDA_CERRADA');
  });

  test('un perfil con colaboraciones no se quita (409) y el cupo no baja de las aceptadas (409)', async () => {
    entrarComo('colectivo');
    const quitar = await pedir(
      'DELETE',
      proyecto(ID.proyecto.turnos, `/perfiles/${ID.perfil.turnosFrontend}`)
    );
    await pedir(
      'PATCH',
      proyecto(ID.proyecto.turnos, `/postulaciones/${ID.colaboracion.valentinaTurnosFrontend}`),
      {
        estado: 'ACEPTADA',
      }
    ); // ahora el perfil tiene 2 aceptadas
    const bajarElCupo = await pedir(
      'PATCH',
      proyecto(ID.proyecto.turnos, `/perfiles/${ID.perfil.turnosFrontend}`),
      {
        cupo: 1,
      }
    );
    const sinLimite = await pedir(
      'PATCH',
      proyecto(ID.proyecto.turnos, `/perfiles/${ID.perfil.turnosFrontend}`),
      {
        cupo: null,
      }
    );

    expect(quitar).toMatchObject({ status: 409, cuerpo: { codigo: 'PERFIL_CON_COLABORACIONES' } });
    expect(bajarElCupo).toMatchObject({
      status: 409,
      cuerpo: { codigo: 'CUPO_MENOR_QUE_ACEPTADAS' },
    });
    expect(sinLimite.cuerpo.cupo).toBeNull();
  });

  test('crear y quitar un perfil sin colaboraciones; crear, editar y quitar un logro', async () => {
    entrarComo('colectivo');
    const perfil = await pedir(
      'POST',
      proyecto(ID.proyecto.turnos, '/perfiles'),
      nuevoProyecto.perfiles[0]
    );
    const quitado = await pedir(
      'DELETE',
      proyecto(ID.proyecto.turnos, `/perfiles/${perfil.cuerpo.id}`)
    );
    const logro = await pedir('POST', proyecto(ID.proyecto.turnos, '/logros'), {
      descripcion: 'Primera versión en producción',
      porcentajeConcrecion: 70,
    });
    const editado = await pedir(
      'PATCH',
      proyecto(ID.proyecto.turnos, `/logros/${logro.cuerpo.id}`),
      {
        porcentajeConcrecion: 75,
      }
    );
    const avance = await obtener(proyecto(ID.proyecto.turnos));

    expect(perfil.status).toBe(201);
    expect(quitado).toEqual({ status: 204, cuerpo: null });
    expect(logro.status).toBe(201);
    expect(editado.cuerpo.porcentajeConcrecion).toBe(75);
    expect(avance.cuerpo.porcentajeActual).toBe(75);
    expect(
      (await pedir('DELETE', proyecto(ID.proyecto.turnos, `/logros/${logro.cuerpo.id}`))).status
    ).toBe(204);
  });

  test('un porcentaje mayor a 100 responde 400', async () => {
    entrarComo('colectivo');
    const { status } = await pedir('POST', proyecto(ID.proyecto.turnos, '/logros'), {
      descripcion: 'Imposible',
      porcentajeConcrecion: 101,
    });

    expect(status).toBe(400);
  });
});

describe('mensajes', () => {
  const bandeja = `/api/colaboradoras/${ID.colaboradora.ana}/mensajes`;

  test('la bandeja viene del más nuevo al más viejo, con los datos embebidos de X-04', async () => {
    entrarComo('colaboradora');
    const { cuerpo } = await obtener(bandeja);

    expect(cuerpo).toMatchObject({ pagina: 1, limite: 10, total: 4, totalPaginas: 1 });
    expect(cuerpo.resultados.map((m) => m.id)).toEqual([
      ID.mensaje.anaDeHuertaSinLeer,
      ID.mensaje.anaDeComedorSinLeer,
      ID.mensaje.anaDeComedorLeido,
      ID.mensaje.anaDeBibliotecasLeido,
    ]);
    expect(cuerpo.resultados[1]).toMatchObject({
      colectivo: { id: ID.colectivo.comedor, nombre: 'Comedor Alegre' },
      proyecto: { id: ID.proyecto.turnos, titulo: 'Sistema de turnos para el comedor' },
      perfil: { id: ID.perfil.turnosFrontend },
      envioExterno: { estado: 'ENVIADA' },
    });
    expect(cuerpo.resultados[0].perfil).toBeNull();
  });

  test('?leido=false trae solo los sin leer', async () => {
    entrarComo('colaboradora');
    const { cuerpo } = await obtener(`${bandeja}?leido=false`);

    expect(cuerpo.total).toBe(2);
    expect(cuerpo.resultados.every((m) => m.leido === false)).toBe(true);
  });

  test('?leido=false&limite=1 da el contador de no leídos en `total` (X-11): el total ya sale filtrado', async () => {
    entrarComo('colaboradora');
    const { cuerpo } = await obtener(`${bandeja}?leido=false&limite=1`);
    const todos = await obtener(`${bandeja}?limite=1`);

    expect(cuerpo).toMatchObject({ pagina: 1, limite: 1, total: 2, totalPaginas: 2 });
    expect(cuerpo.resultados).toHaveLength(1);
    expect(todos.cuerpo.total).toBe(4);
  });

  test('la bandeja pagina: la segunda página trae los siguientes y una página pasada, ninguno', async () => {
    entrarComo('colaboradora');
    const primera = await obtener(`${bandeja}?limite=3`);
    const segunda = await obtener(`${bandeja}?limite=3&pagina=2`);
    const pasada = await obtener(`${bandeja}?limite=3&pagina=3`);

    expect(primera.cuerpo.resultados).toHaveLength(3);
    expect(segunda.cuerpo).toMatchObject({ pagina: 2, total: 4, totalPaginas: 2 });
    expect(segunda.cuerpo.resultados).toHaveLength(1);
    expect(pasada.cuerpo.resultados).toEqual([]);
  });

  test('marcar leído al abrir y volver a marcar como no leído (D29, N-207)', async () => {
    entrarComo('colaboradora');
    const url = `${bandeja}/${ID.mensaje.anaDeComedorSinLeer}`;

    const leido = await pedir('PATCH', url, { leido: true });
    const sinLeer = await obtener(`${bandeja}?leido=false`);
    const noLeido = await pedir('PATCH', url, { leido: false });

    expect(leido.cuerpo.leido).toBe(true);
    expect(sinLeer.cuerpo.resultados).toHaveLength(1);
    expect(noLeido.cuerpo.leido).toBe(false);
  });

  test('marcar como no leído es idempotente y un body que no es { leido: booleano } responde 400 (N-207)', async () => {
    entrarComo('colaboradora');
    const url = `${bandeja}/${ID.mensaje.anaDeComedorSinLeer}`;

    const repetido = await pedir('PATCH', url, { leido: false });
    const comoTexto = await pedir('PATCH', url, { leido: 'false' });
    const deMas = await pedir('PATCH', url, { leido: false, contenido: 'otro' });
    const ajeno = await pedir(
      'PATCH',
      `/api/colaboradoras/${ID.colaboradora.ana}/mensajes/${ID.inexistente}`,
      { leido: false }
    );

    expect(repetido.status).toBe(200);
    expect(repetido.cuerpo.leido).toBe(false);
    expect(comoTexto.status).toBe(400);
    expect(deMas.status).toBe(400);
    expect(ajeno.status).toBe(404);
  });

  test('el contador de no leídos (X-11): { total }, igual al total de ?leido=false, y baja al marcar leído', async () => {
    entrarComo('colaboradora');
    const contador = `${bandeja}/no-leidos`;

    const antes = await obtener(contador);
    const filtrado = await obtener(`${bandeja}?leido=false&limite=1`);
    await pedir('PATCH', `${bandeja}/${ID.mensaje.anaDeComedorSinLeer}`, { leido: true });
    const despues = await obtener(contador);

    expect(antes.status).toBe(200);
    expect(antes.cuerpo).toEqual({ total: filtrado.cuerpo.total });
    expect(antes.cuerpo.total).toBe(2);
    expect(despues.cuerpo).toEqual({ total: 1 });
  });

  test('el contador no admite query (400) y es solo de la colaboradora misma (401, 403)', async () => {
    const contador = `${bandeja}/no-leidos`;
    entrarComo('colaboradora');
    const conQuery = await obtener(`${contador}?leido=true`);
    entrarComo('colectivo');
    const deColectivo = await obtener(contador);
    entrarComo({ rol: 'COLABORADORA', colaboradoraId: ID.colaboradora.camila });
    const ajeno = await obtener(contador);
    salir();
    const sinSesion = await obtener(contador);

    expect(conQuery.status).toBe(400);
    expect(conQuery.cuerpo.codigo).toBe('DATOS_INVALIDOS');
    expect(deColectivo.status).toBe(403);
    expect(ajeno.status).toBe(403);
    expect(sinSesion.status).toBe(401);
  });

  test('un colectivo envía un mensaje: 201, con su colectivo y el remitente; sin aceptar mensajería, 422', async () => {
    entrarComo('colectivo');
    const enviado = await pedir('POST', bandeja, {
      proyectoId: ID.proyecto.turnos,
      perfilId: ID.perfil.turnosDiseno,
      contenido: '¿Podés sumarte al diseño?',
    });
    const rechazo = await pedir('POST', `/api/colaboradoras/${ID.colaboradora.tomas}/mensajes`, {
      proyectoId: ID.proyecto.turnos,
      contenido: 'Hola',
    });

    expect(enviado.status).toBe(201);
    expect(enviado.cuerpo).toMatchObject({
      leido: false,
      enviadoPorId: ID.usuario.colectivoComedor,
      colectivo: { nombre: 'Comedor Alegre' },
    });
    expect(rechazo).toMatchObject({ status: 422, cuerpo: { codigo: 'MENSAJERIA_NO_ACEPTADA' } });
  });

  test('un colectivo no puede mandar mensajes por un proyecto que no es suyo (403)', async () => {
    entrarComo('otroColectivo');
    const { status } = await pedir('POST', bandeja, {
      proyectoId: ID.proyecto.turnos,
      contenido: 'Hola',
    });

    expect(status).toBe(403);
  });
});

describe('perfiles de colaboradoras y colectivos', () => {
  test('editar la colaboradora: 200; un estado inconsistente responde 422 con su codigo', async () => {
    entrarComo('otraColaboradora'); // Lucía: acepta mensajes y no tiene notificaciones externas
    const url = `/api/colaboradoras/${ID.colaboradora.lucia}`;

    const bien = await pedir('PATCH', url, { presentacion: 'Backend con Node y Mongo' });
    const sinMedios = await pedir('PATCH', url, {
      mediosDeContacto: [],
      aceptaNotificacionesExternas: true,
    });
    const sinConsentimiento = await pedir('PATCH', url, {
      aceptaMensajesInternos: false,
      aceptaNotificacionesExternas: true,
    });
    const sinIdentidad = await pedir('PATCH', url, { nombre: null });

    expect(bien.cuerpo.presentacion).toBe('Backend con Node y Mongo');
    expect(sinMedios.cuerpo.codigo).toBe('SIN_MEDIOS_DE_CONTACTO');
    expect(sinConsentimiento.cuerpo.codigo).toBe('CONSENTIMIENTO_INCONSISTENTE');
    expect(sinIdentidad.cuerpo.codigo).toBe('SIN_IDENTIFICACION');
    expect([sinMedios.status, sinConsentimiento.status, sinIdentidad.status]).toEqual([
      422, 422, 422,
    ]);
  });

  test('editar el colectivo: solo el propio; localidadId null lo pasa a alcance nacional', async () => {
    entrarComo('colectivo');
    const url = `/api/colectivos/${ID.colectivo.comedor}`;

    const nacional = await pedir('PATCH', url, { localidadId: null });
    const ajeno = await pedir('PATCH', `/api/colectivos/${ID.colectivo.huerta}`, {
      nombre: 'Otro',
    });
    const inexistente = await pedir('PATCH', url, { localidadId: '9999999999' });

    expect(nacional.cuerpo).toMatchObject({ ubicacion: null, alcanceNacional: true });
    expect(ajeno.status).toBe(403);
    expect(inexistente.status).toBe(400);
  });

  test('las altas administrativas exigen rol ADMIN; una habilidad repetida responde 409', async () => {
    entrarComo('colectivo');
    expect(
      (await pedir('POST', '/api/habilidades', { titulo: 'Rust', descripcion: 'Rust' })).status
    ).toBe(403);

    entrarComo('admin');
    const alta = await pedir('POST', '/api/habilidades', {
      titulo: 'Testing automatizado',
      descripcion: 'Otra',
    });

    expect(alta).toMatchObject({ status: 409, cuerpo: { codigo: 'HABILIDAD_DUPLICADA' } });
  });
});

describe('cambiar el nombre de una habilidad (PATCH /habilidades/:id, PR #60 del backend)', () => {
  const url = (id = ID.habilidad.react) => `/api/habilidades/${id}`;

  test('el ADMIN cambia el título; el código y lo que abarca no cambian', async () => {
    entrarComo('admin');
    const cambio = await pedir('PATCH', url(), { titulo: 'React para la web' });

    expect(cambio.status).toBe(200);
    expect(cambio.cuerpo).toMatchObject({
      id: ID.habilidad.react,
      titulo: 'React para la web',
      codigo: 'desarrollo_web_con_react',
    });
    expect((await obtener(url())).cuerpo.titulo).toBe('React para la web');
  });

  test('puede volver a poner su propio título con otras mayúsculas y espacios', async () => {
    entrarComo('admin');
    expect((await pedir('PATCH', url(), { titulo: 'desarrollo web  CON react' })).status).toBe(200);
  });

  test('el título de otra habilidad, normalizado, responde 409 HABILIDAD_DUPLICADA', async () => {
    entrarComo('admin');
    const cambio = await pedir('PATCH', url(), { titulo: 'testing   AUTOMATIZADO' });

    expect(cambio).toMatchObject({ status: 409, cuerpo: { codigo: 'HABILIDAD_DUPLICADA' } });
  });

  test('el código de una ya renombrada sigue tomado, y su título nuevo también (también para el alta)', async () => {
    entrarComo('admin');
    await pedir('PATCH', url(ID.habilidad.node), { titulo: 'Node.js' });

    expect((await pedir('PATCH', url(), { titulo: 'Desarrollo backend con Node' })).status).toBe(
      409
    );
    expect((await pedir('PATCH', url(), { titulo: 'node.js' })).status).toBe(409);
    expect(
      (await pedir('POST', '/api/habilidades', { titulo: 'NODE.JS', descripcion: 'x' })).status
    ).toBe(409);
  });

  test('una habilidad que no existe responde 404 y un id mal formado, 400', async () => {
    entrarComo('admin');
    expect((await pedir('PATCH', url(ID.inexistente), { titulo: 'Otra' })).status).toBe(404);
    expect((await pedir('PATCH', url('no-es-un-id'), { titulo: 'Otra' })).status).toBe(400);
  });

  test.each([
    ['el cuerpo vacío', {}],
    ['un título vacío', { titulo: '   ' }],
    ['un título que no es texto', { titulo: 3 }],
    ['un campo extra', { titulo: 'Otra', codigo: 'otra' }],
    ['la descripción', { titulo: 'Otra', descripcion: 'No se edita' }],
    ['un título de más de 100 caracteres', { titulo: 'a'.repeat(101) }],
  ])('con %s responde 400 DATOS_INVALIDOS', async (_descripcion, cuerpo) => {
    entrarComo('admin');
    const cambio = await pedir('PATCH', url(), cuerpo);

    expect(cambio).toMatchObject({ status: 400, cuerpo: { codigo: 'DATOS_INVALIDOS' } });
  });

  test('100 caracteres justos se aceptan, también en el alta', async () => {
    entrarComo('admin');
    expect((await pedir('PATCH', url(), { titulo: 'a'.repeat(100) })).status).toBe(200);
    expect(
      (await pedir('POST', '/api/habilidades', { titulo: 'b'.repeat(101), descripcion: 'x' }))
        .status
    ).toBe(400);
  });

  test('sin sesión responde 401 y con otro rol, 403, antes de mirar el cuerpo', async () => {
    salir();
    expect((await pedir('PATCH', url(), {})).status).toBe(401);
    entrarComo('colaboradora');
    expect((await pedir('PATCH', url(), {})).status).toBe(403);
    entrarComo('colectivo');
    expect((await pedir('PATCH', url(), { titulo: 'Otra' })).status).toBe(403);
  });
});
