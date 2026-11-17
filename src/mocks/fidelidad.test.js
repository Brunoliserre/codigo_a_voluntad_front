import { describe, expect, test } from 'vitest';
import { db } from './estado.js';
import { ID } from './fixtures/index.js';
import { obtener, pedir } from './pedir.js';
import { entrarComo } from './sesion.js';

// Los mocks responden lo mismo que el backend de origin/main, 39b0251 (src/services/): referencias que no existen,
// orden de las validaciones, avance del proyecto y orden de los listados. Cada bloque cita el servicio del backend.

const proyecto = (id, resto = '') => `/api/proyectos/${id}${resto}`;

describe('habilidades y localidades inexistentes: 400 DATOS_INVALIDOS sin errores[] (habilidadService.obtenerPorIds)', () => {
  const sinErrores = (respuesta, texto) => {
    expect(respuesta.status).toBe(400);
    expect(respuesta.cuerpo.codigo).toBe('DATOS_INVALIDOS');
    expect(respuesta.cuerpo.message).toContain(texto);
    expect(respuesta.cuerpo).not.toHaveProperty('errores');
  };
  const perfil = (habilidad) => ({
    descripcion: 'Frontend',
    compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 4 },
    modalidades: ['GRATUITA'],
    habilidadesRequeridasIds: [habilidad],
  });

  test('alta de un perfil, edición de un perfil y alta de un proyecto con perfiles', async () => {
    entrarComo('colectivo');
    const alta = await pedir(
      'POST',
      proyecto(ID.proyecto.turnos, '/perfiles'),
      perfil(ID.inexistente)
    );
    const edicion = await pedir(
      'PATCH',
      proyecto(ID.proyecto.turnos, `/perfiles/${ID.perfil.turnosFrontend}`),
      { descripcion: 'No debería guardarse', habilidadesOpcionalesIds: [ID.inexistente] }
    );
    const nuevo = await pedir('POST', '/api/proyectos', {
      titulo: 'Agenda',
      descripcion: 'Una agenda',
      perfiles: [perfil(ID.habilidad.react), perfil(ID.inexistente)],
    });
    const proyectos = await obtener('/api/proyectos');
    const perfiles = await obtener(proyecto(ID.proyecto.turnos, '/perfiles'));

    sinErrores(alta, 'No existen las siguientes habilidades');
    sinErrores(edicion, ID.inexistente);
    sinErrores(nuevo, ID.inexistente);
    // Un 400 no deja nada a medio modificar
    expect(proyectos.cuerpo.total).toBe(8);
    expect(perfiles.cuerpo.map((p) => p.descripcion)).not.toContain('No debería guardarse');
  });

  test('alta administrativa y edición de una colaboradora, y registro', async () => {
    entrarComo('admin');
    const alta = await pedir('POST', '/api/colaboradoras', {
      nickname: 'nueva',
      habilidadIds: [ID.habilidad.react, ID.inexistente],
    });
    const registro = await pedir('POST', '/api/auth/registro', {
      tipo: 'COLABORADORA',
      email: 'nueva@mail.com',
      password: 'una-clave-larga',
      colaboradora: { nickname: 'nueva', habilidadIds: [ID.inexistente] },
    });
    entrarComo('colaboradora');
    const edicion = await pedir('PATCH', `/api/colaboradoras/${ID.colaboradora.ana}`, {
      habilidadIds: [ID.inexistente],
    });

    sinErrores(alta, ID.inexistente);
    sinErrores(registro, ID.inexistente);
    sinErrores(edicion, ID.inexistente);
  });

  test('una localidad inexistente: alta administrativa, edición y registro dan lo mismo, no un 422', async () => {
    entrarComo('admin');
    const alta = await pedir('POST', '/api/colectivos', {
      nombre: 'Nuevo',
      descripcion: 'Un colectivo',
      tipoColectivo: 'ONG',
      localidadId: '9999999999',
    });
    const registro = await pedir('POST', '/api/auth/registro', {
      tipo: 'COLECTIVO',
      email: 'nuevo@mail.com',
      password: 'una-clave-larga',
      colectivo: {
        nombre: 'Nuevo',
        descripcion: 'Un colectivo',
        tipoColectivo: 'ONG',
        localidadId: '9999999999',
      },
    });
    entrarComo('colectivo');
    const edicion = await pedir('PATCH', `/api/colectivos/${ID.colectivo.comedor}`, {
      localidadId: '9999999999',
    });

    sinErrores(alta, 'No existe la localidad');
    sinErrores(registro, 'No existe la localidad');
    sinErrores(edicion, 'No existe la localidad');
  });
});

describe('mensajes: el orden de las validaciones (mensaje-interno.service.js)', () => {
  const aAna = `/api/colaboradoras/${ID.colaboradora.ana}/mensajes`;

  test('un proyecto que no existe responde 422 REFERENCIA_INEXISTENTE, y una colaboradora que no existe, 404', async () => {
    entrarComo('colectivo');
    const proyectoInexistente = await pedir('POST', aAna, {
      proyectoId: ID.inexistente,
      contenido: 'Hola',
    });
    const colaboradoraInexistente = await pedir(
      'POST',
      `/api/colaboradoras/${ID.inexistente}/mensajes`,
      { proyectoId: ID.inexistente, contenido: 'Hola' }
    );

    expect(proyectoInexistente).toMatchObject({
      status: 422,
      cuerpo: { codigo: 'REFERENCIA_INEXISTENTE' },
    });
    expect(colaboradoraInexistente).toMatchObject({
      status: 404,
      cuerpo: { codigo: 'NO_ENCONTRADO' },
    });
  });

  test('un perfil que no es del proyecto responde 422, y el dueño se revisa antes que el perfil', async () => {
    entrarComo('colectivo');
    const perfilAjeno = await pedir('POST', aAna, {
      proyectoId: ID.proyecto.turnos,
      perfilId: ID.perfil.mapaDatos,
      contenido: 'Hola',
    });
    entrarComo('otroColectivo');
    const ajeno = await pedir('POST', aAna, {
      proyectoId: ID.proyecto.turnos,
      perfilId: ID.perfil.mapaDatos,
      contenido: 'Hola',
    });

    expect(perfilAjeno).toMatchObject({
      status: 422,
      cuerpo: { codigo: 'REFERENCIA_INEXISTENTE' },
    });
    expect(ajeno.status).toBe(403);
  });

  test('desde un proyecto finalizado responde 409 PROYECTO_FINALIZADO, antes que MENSAJERIA_NO_ACEPTADA', async () => {
    entrarComo({ rol: 'COLECTIVO', colectivoId: ID.colectivo.tejiendoRedes }); // dueño del portal, finalizado
    const finalizado = await pedir('POST', aAna, {
      proyectoId: ID.proyecto.portalCooperativas,
      contenido: 'Hola',
    });
    // Tomás no acepta mensajes, pero el proyecto finalizado se revisa antes
    const aTomas = await pedir('POST', `/api/colaboradoras/${ID.colaboradora.tomas}/mensajes`, {
      proyectoId: ID.proyecto.portalCooperativas,
      contenido: 'Hola',
    });

    expect(finalizado).toMatchObject({ status: 409, cuerpo: { codigo: 'PROYECTO_FINALIZADO' } });
    expect(aTomas).toMatchObject({ status: 409, cuerpo: { codigo: 'PROYECTO_FINALIZADO' } });
  });

  test('si pidió avisos externos y no tiene medios de contacto responde 422 SIN_MEDIOS_DE_CONTACTO', async () => {
    // El estado no se puede armar por la API (lo impide la validación del perfil): se fuerza en la tabla
    db.colaboradoras.find((c) => c.id === ID.colaboradora.ana).mediosDeContacto = [];
    entrarComo('colectivo');
    const alta = await pedir('POST', aAna, { proyectoId: ID.proyecto.turnos, contenido: 'Hola' });

    expect(alta).toMatchObject({ status: 422, cuerpo: { codigo: 'SIN_MEDIOS_DE_CONTACTO' } });
  });
});

describe('avance del proyecto: el del último logro cargado, no el de la fecha más reciente (proyecto.js)', () => {
  test('un logro con una fecha anterior a otro pasa a ser el avance si se cargó último', async () => {
    entrarComo('colectivo');
    await pedir('POST', proyecto(ID.proyecto.turnos, '/logros'), {
      descripcion: 'Un hito que se anotó tarde',
      porcentajeConcrecion: 30,
      fecha: '2026-01-15T12:00:00.000Z', // anterior a los dos logros que ya están (20 % y 45 %)
    });
    const { cuerpo } = await obtener(proyecto(ID.proyecto.turnos));
    const logros = await obtener(proyecto(ID.proyecto.turnos, '/logros'));

    expect(cuerpo.porcentajeActual).toBe(30);
    // Los logros vuelven en el orden en que se cargaron
    expect(logros.cuerpo.map((l) => l.porcentajeConcrecion)).toEqual([20, 45, 30]);
  });

  test('cambiar la fecha de un logro viejo no cambia el avance', async () => {
    entrarComo('colectivo');
    await pedir('PATCH', proyecto(ID.proyecto.turnos, `/logros/${ID.logro.turnosMaqueta}`), {
      fecha: '2026-11-01T12:00:00.000Z', // ahora es la fecha más reciente, pero no es el último cargado
    });
    const { cuerpo } = await obtener(proyecto(ID.proyecto.turnos));

    expect(cuerpo.porcentajeActual).toBe(45);
  });

  test('borrar el último deja el avance del anterior; sin logros es 0', async () => {
    entrarComo('colectivo');
    await pedir('DELETE', proyecto(ID.proyecto.turnos, `/logros/${ID.logro.turnosAltas}`));
    const conUno = await obtener(proyecto(ID.proyecto.turnos));
    await pedir('DELETE', proyecto(ID.proyecto.turnos, `/logros/${ID.logro.turnosMaqueta}`));
    const sinLogros = await obtener(proyecto(ID.proyecto.turnos));

    expect(conUno.cuerpo.porcentajeActual).toBe(20);
    expect(sinLogros.cuerpo.porcentajeActual).toBe(0);
  });
});

describe('bajas: bajaPor de las pendientes canceladas (colaboracion.service.js, desanotar)', () => {
  test('al desanotarse, la pendiente cancelada queda sin bajaPor (solo el cierre del proyecto lo pone)', async () => {
    // Ana es aceptada en turnosFrontend. Se le da Node para que pueda tener también una pendiente en turnosBackend
    entrarComo('colaboradora');
    await pedir('PATCH', `/api/colaboradoras/${ID.colaboradora.ana}`, {
      habilidadIds: [ID.habilidad.react, ID.habilidad.node],
    });
    const pendiente = await pedir('POST', proyecto(ID.proyecto.turnos, '/postulaciones'), {
      perfilId: ID.perfil.turnosBackend,
    });
    const baja = await pedir(
      'PATCH',
      `/api/colaboradoras/${ID.colaboradora.ana}/postulaciones/${ID.colaboracion.anaTurnosFrontend}`,
      { estado: 'FINALIZADA', motivo: 'No me da el tiempo' }
    );
    entrarComo('colectivo');
    const recibidas = await obtener(proyecto(ID.proyecto.turnos, '/postulaciones?limite=50'));
    const cancelada = recibidas.cuerpo.resultados.find((c) => c.id === pendiente.cuerpo.id);

    expect(pendiente.status).toBe(201);
    expect(baja.cuerpo).toMatchObject({ estado: 'FINALIZADA', bajaPor: 'COLABORADORA' });
    expect(cancelada).toMatchObject({ estado: 'CANCELADA', bajaPor: null });
    expect(cancelada.fechaFin).not.toBeNull();
  });

  test('al finalizar el proyecto, la pendiente cancelada sí queda con CIERRE_DEL_PROYECTO', async () => {
    entrarComo('colectivo');
    await pedir('PATCH', proyecto(ID.proyecto.turnos), { estado: 'FINALIZADO' });
    const { cuerpo } = await obtener(proyecto(ID.proyecto.turnos, '/postulaciones?limite=50'));
    const pendiente = cuerpo.resultados.find(
      (c) => c.id === ID.colaboracion.valentinaTurnosFrontend
    );

    expect(pendiente).toMatchObject({ estado: 'CANCELADA', bajaPor: 'CIERRE_DEL_PROYECTO' });
  });
});

describe('orden de los listados: ?orden=recientes (el defecto) es el último dado de alta primero', () => {
  test('lo que se crea sale primero de proyectos, de los proyectos del colectivo y de colaboradoras, y con antiguos queda al final', async () => {
    entrarComo('colectivo');
    const proyectoNuevo = await pedir('POST', '/api/proyectos', {
      titulo: 'Agenda del merendero',
      descripcion: 'Una agenda compartida',
      perfiles: [
        {
          descripcion: 'Frontend',
          compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 4 },
          modalidades: ['GRATUITA'],
          habilidadesRequeridasIds: [ID.habilidad.react],
        },
      ],
    });
    entrarComo('admin');
    const colaboradoraNueva = await pedir('POST', '/api/colaboradoras', {
      nickname: 'recien.llegada',
    });
    const delColectivoRuta = `/api/colectivos/${ID.colectivo.comedor}/proyectos`;
    const proyectos = await obtener('/api/proyectos');
    const delColectivo = await obtener(delColectivoRuta);
    const colaboradoras = await obtener('/api/colaboradoras');

    expect(proyectos.cuerpo.resultados[0].id).toBe(proyectoNuevo.cuerpo.id);
    expect(delColectivo.cuerpo.resultados[0].id).toBe(proyectoNuevo.cuerpo.id);
    expect(colaboradoras.cuerpo.resultados[0].id).toBe(colaboradoraNueva.cuerpo.id);

    const proyectosAntiguos = await obtener('/api/proyectos?orden=antiguos&limite=50');
    const delColectivoAntiguos = await obtener(`${delColectivoRuta}?orden=antiguos`);
    const colaboradorasAntiguas = await obtener('/api/colaboradoras?orden=antiguos&limite=50');

    expect(proyectosAntiguos.cuerpo.resultados.at(-1).id).toBe(proyectoNuevo.cuerpo.id);
    expect(delColectivoAntiguos.cuerpo.resultados.at(-1).id).toBe(proyectoNuevo.cuerpo.id);
    expect(colaboradorasAntiguas.cuerpo.resultados.at(-1).id).toBe(colaboradoraNueva.cuerpo.id);
  });

  test('antiguos es el orden de alta (el de la tabla) y recientes, exactamente el inverso', async () => {
    const recientes = await obtener('/api/proyectos?orden=recientes&limite=50');
    const antiguos = await obtener('/api/proyectos?orden=antiguos&limite=50');
    const porDefecto = await obtener('/api/proyectos?limite=50');

    expect(antiguos.cuerpo.resultados[0].id).toBe(ID.proyecto.turnos);
    expect(antiguos.cuerpo.resultados.at(-1).id).toBe(ID.proyecto.feriaVendimia);
    expect(recientes.cuerpo.resultados.map((p) => p.id)).toEqual(
      antiguos.cuerpo.resultados.map((p) => p.id).reverse()
    );
    expect(porDefecto.cuerpo).toEqual(recientes.cuerpo);
  });

  test('el orden se aplica antes de paginar: la primera página es lo más nuevo', async () => {
    const { cuerpo } = await obtener('/api/proyectos?limite=2');

    expect(cuerpo.resultados.map((p) => p.id)).toEqual([
      ID.proyecto.feriaVendimia,
      ID.proyecto.portalCooperativas,
    ]);
  });

  test('colectivos, postulaciones y mensajes también traen lo más nuevo primero, y antiguos lo invierte', async () => {
    const colectivos = await obtener('/api/colectivos');
    const colectivosAntiguos = await obtener('/api/colectivos?orden=antiguos');
    entrarComo('colectivo');
    const recibidas = await obtener(proyecto(ID.proyecto.turnos, '/postulaciones'));
    const recibidasAntiguas = await obtener(
      proyecto(ID.proyecto.turnos, '/postulaciones?orden=antiguos')
    );
    entrarComo('colaboradora');
    const propias = await obtener(`/api/colaboradoras/${ID.colaboradora.ana}/postulaciones`);
    const propiasAntiguas = await obtener(
      `/api/colaboradoras/${ID.colaboradora.ana}/postulaciones?orden=antiguos`
    );

    expect(colectivos.cuerpo.resultados[0].id).toBe(ID.colectivo.vendimia);
    expect(colectivosAntiguos.cuerpo.resultados[0].id).toBe(ID.colectivo.comedor);
    expect(recibidas.cuerpo.resultados[0].id).toBe(ID.colaboracion.sinContactoTurnosDiseno);
    expect(recibidasAntiguas.cuerpo.resultados[0].id).toBe(ID.colaboracion.anaTurnosFrontend);
    expect(propias.cuerpo.resultados.map((c) => c.id)).toEqual(
      propiasAntiguas.cuerpo.resultados.map((c) => c.id).reverse()
    );
  });

  test('la bandeja se ordena por la fecha del mensaje, no por el orden de la tabla', async () => {
    entrarComo('colaboradora');
    const ruta = `/api/colaboradoras/${ID.colaboradora.ana}/mensajes`;
    const recientes = await obtener(ruta);
    const antiguos = await obtener(`${ruta}?orden=antiguos`);
    const fechas = (respuesta) => respuesta.cuerpo.resultados.map((m) => m.fecha);

    expect(fechas(recientes)).toEqual([...fechas(recientes)].sort().reverse());
    expect(fechas(antiguos)).toEqual([...fechas(antiguos)].sort());
    expect(fechas(antiguos)).toEqual(fechas(recientes).reverse());
  });

  test('un orden que no existe responde 400 en todos los listados paginados', async () => {
    entrarComo('colaboradora');
    // Los proyectos admiten además titulo, avance y cierre; los demás listados, solo recientes y antiguos
    const deProyectos = ['/api/proyectos', `/api/colectivos/${ID.colectivo.comedor}/proyectos`];
    const rutas = [
      '/api/colaboradoras',
      '/api/colectivos',
      `/api/colaboradoras/${ID.colaboradora.ana}/postulaciones`,
      `/api/colaboradoras/${ID.colaboradora.ana}/mensajes`,
    ];

    for (const ruta of deProyectos) {
      const { status, cuerpo } = await obtener(`${ruta}?orden=por_nombre`);

      expect(status).toBe(400);
      expect(cuerpo.errores).toEqual([
        { campo: 'orden', mensaje: 'Debe ser uno de: recientes, antiguos, titulo, avance, cierre' },
      ]);
    }
    for (const ruta of rutas) {
      // titulo es un orden de proyectos: en el resto, un 400
      for (const orden of ['por_nombre', 'titulo']) {
        const { status, cuerpo } = await obtener(`${ruta}?orden=${orden}`);

        expect(status).toBe(400);
        expect(cuerpo.errores).toEqual([
          { campo: 'orden', mensaje: 'Debe ser uno de: recientes, antiguos' },
        ]);
      }
    }
    entrarComo('colectivo');
    const recibidas = await obtener(proyecto(ID.proyecto.turnos, '/postulaciones?orden=x'));
    expect(recibidas.status).toBe(400);
  });
});

describe('listas de ids sin repetidos (listaDeIds, comunes.schema.js)', () => {
  test('un perfil, una edición de perfil y una colaboradora con ids repetidos responden 400', async () => {
    entrarComo('colectivo');
    const alta = await pedir('POST', proyecto(ID.proyecto.turnos, '/perfiles'), {
      descripcion: 'Frontend',
      compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 4 },
      modalidades: ['GRATUITA'],
      habilidadesRequeridasIds: [ID.habilidad.react, ID.habilidad.react],
    });
    const edicion = await pedir(
      'PATCH',
      proyecto(ID.proyecto.turnos, `/perfiles/${ID.perfil.turnosFrontend}`),
      { habilidadesOpcionalesIds: [ID.habilidad.node, ID.habilidad.node] }
    );
    entrarComo('colaboradora');
    const colaboradora = await pedir('PATCH', `/api/colaboradoras/${ID.colaboradora.ana}`, {
      habilidadIds: [ID.habilidad.react, ID.habilidad.react],
    });

    expect(alta.cuerpo.errores).toEqual([
      { campo: 'habilidadesRequeridasIds', mensaje: 'No puede tener ids repetidos' },
    ]);
    expect(edicion.cuerpo.errores).toEqual([
      { campo: 'habilidadesOpcionalesIds', mensaje: 'No puede tener ids repetidos' },
    ]);
    expect(colaboradora.cuerpo.errores).toEqual([
      { campo: 'habilidadIds', mensaje: 'No puede tener ids repetidos' },
    ]);
  });
});

describe('PATCH de un perfil o un logro: se valida el cuerpo (400) antes de buscarlo (404) (proyecto.controller.js)', () => {
  test('un cuerpo inválido sobre un perfil o un logro que no existe responde 400; uno válido, 404', async () => {
    entrarComo('colectivo');
    const perfilInvalido = await pedir(
      'PATCH',
      proyecto(ID.proyecto.turnos, `/perfiles/${ID.inexistente}`),
      { cupo: 0 }
    );
    const perfilInexistente = await pedir(
      'PATCH',
      proyecto(ID.proyecto.turnos, `/perfiles/${ID.inexistente}`),
      { cupo: 3 }
    );
    const logroInvalido = await pedir(
      'PATCH',
      proyecto(ID.proyecto.turnos, `/logros/${ID.inexistente}`),
      { porcentajeConcrecion: 101 }
    );
    const logroInexistente = await pedir(
      'PATCH',
      proyecto(ID.proyecto.turnos, `/logros/${ID.inexistente}`),
      { porcentajeConcrecion: 50 }
    );

    expect(perfilInvalido.status).toBe(400);
    expect(perfilInexistente.status).toBe(404);
    expect(logroInvalido.status).toBe(400);
    expect(logroInexistente.status).toBe(404);
  });

  test('un id de perfil mal formado también es 400, aunque el cuerpo esté bien', async () => {
    entrarComo('colectivo');
    const { status } = await pedir('PATCH', proyecto(ID.proyecto.turnos, '/perfiles/xx'), {
      cupo: 3,
    });

    expect(status).toBe(400);
  });
});

describe('dar de baja una postulación que no está ACEPTADA: el estado se revisa antes que el proyecto (colaboracion.service.js, darDeBaja)', () => {
  test('el colectivo, en un proyecto finalizado: ESTADO_COLABORACION_INVALIDO con «dar de baja»; rechazar sigue dando PROYECTO_FINALIZADO', async () => {
    entrarComo('colectivo');
    await pedir('PATCH', proyecto(ID.proyecto.turnos), { estado: 'FINALIZADO' });
    const baja = await pedir(
      'PATCH',
      proyecto(ID.proyecto.turnos, `/postulaciones/${ID.colaboracion.valentinaTurnosFrontend}`),
      { estado: 'FINALIZADA' }
    );
    const rechazo = await pedir(
      'PATCH',
      proyecto(ID.proyecto.turnos, `/postulaciones/${ID.colaboracion.valentinaTurnosFrontend}`),
      { estado: 'RECHAZADA' }
    );

    expect(baja).toMatchObject({ status: 409, cuerpo: { codigo: 'ESTADO_COLABORACION_INVALIDO' } });
    expect(baja.cuerpo.message).toBe(
      'No se puede dar de baja una colaboración en estado CANCELADA'
    );
    expect(rechazo).toMatchObject({ status: 409, cuerpo: { codigo: 'PROYECTO_FINALIZADO' } });
  });

  test('la colaboradora, igual: darse de baja de una ya finalizada es ESTADO_COLABORACION_INVALIDO y cancelar sigue dando PROYECTO_FINALIZADO', async () => {
    entrarComo('colectivo');
    await pedir('PATCH', proyecto(ID.proyecto.turnos), { estado: 'FINALIZADO' });
    entrarComo('colaboradora');
    const ruta = `/api/colaboradoras/${ID.colaboradora.ana}/postulaciones/${ID.colaboracion.anaTurnosFrontend}`;
    const baja = await pedir('PATCH', ruta, { estado: 'FINALIZADA' });
    const cancelacion = await pedir('PATCH', ruta, { estado: 'CANCELADA' });

    expect(baja).toMatchObject({ status: 409, cuerpo: { codigo: 'ESTADO_COLABORACION_INVALIDO' } });
    expect(baja.cuerpo.message).toBe(
      'No se puede dar de baja una colaboración en estado FINALIZADA'
    );
    expect(cancelacion).toMatchObject({ status: 409, cuerpo: { codigo: 'PROYECTO_FINALIZADO' } });
  });
});

describe('participaciones: por fecha de inicio ascendente (colaboracion.repository.js, findParticipaciones)', () => {
  const ascendentes = (fechas) => expect(fechas).toEqual([...fechas].sort());

  test('GET /colaboraciones, las del proyecto y las de la colaboradora', async () => {
    const todas = await obtener('/api/colaboraciones');
    const delProyecto = await obtener(proyecto(ID.proyecto.turnos));
    const delPerfil = await obtener(`/api/colaboradoras/${ID.colaboradora.ana}`);

    expect(todas.cuerpo.length).toBeGreaterThan(2);
    ascendentes(todas.cuerpo.map((c) => c.fechaInicio));
    expect(delProyecto.cuerpo.colaboraciones.length).toBeGreaterThan(1);
    ascendentes(delProyecto.cuerpo.colaboraciones.map((c) => c.fechaInicio));
    expect(delPerfil.cuerpo.colaboraciones.length).toBeGreaterThan(1);
    ascendentes(delPerfil.cuerpo.colaboraciones.map((c) => c.fechaInicio));
  });
});

describe('guards del proyecto: primero la sesión, después el id (esDuenoDelProyecto)', () => {
  test('sin sesión y con un id mal formado responde 401, no 400', async () => {
    const sinSesion = await pedir('PATCH', '/api/proyectos/no-es-un-id', { titulo: 'x' });
    const postulaciones = await obtener('/api/proyectos/no-es-un-id/postulaciones');

    expect(sinSesion).toMatchObject({ status: 401, cuerpo: { codigo: 'NO_AUTENTICADO' } });
    expect(postulaciones.status).toBe(401);
  });

  test('con sesión, un id mal formado responde 400 y uno que no existe, 404', async () => {
    entrarComo('colectivo');
    const malFormado = await pedir('PATCH', '/api/proyectos/no-es-un-id', { titulo: 'x' });
    const inexistente = await pedir('PATCH', proyecto(ID.inexistente), { titulo: 'x' });

    expect(malFormado.status).toBe(400);
    expect(inexistente.status).toBe(404);
  });
});

describe('GET /api/cifras: pública y solo conteos (cifras.service.js, X-12)', () => {
  test('sin sesión, cuenta proyectos ACTIVOS y participaciones ACEPTADA o FINALIZADA, no las demás', async () => {
    const { status, cuerpo } = await obtener('/api/cifras');

    expect(status).toBe(200);
    expect(Object.keys(cuerpo).sort()).toEqual(
      ['colaboraciones', 'colaboradoras', 'colectivos', 'proyectosActivos'].sort()
    );
    // Los fixtures tienen proyectos pausados, cancelados y finalizados, y postulaciones pendientes, rechazadas y
    // canceladas: ninguna entra en la cuenta
    expect(db.proyectos.length).toBeGreaterThan(cuerpo.proyectosActivos);
    expect(db.colaboraciones.length).toBeGreaterThan(cuerpo.colaboraciones);
    expect(cuerpo).toEqual({
      proyectosActivos: 5,
      colectivos: db.colectivos.length,
      colaboradoras: db.colaboradoras.length,
      colaboraciones: 8,
    });
  });

  test('una plataforma sin datos responde todo en 0', async () => {
    for (const tabla of ['proyectos', 'colectivos', 'colaboradoras', 'colaboraciones']) {
      db[tabla].length = 0;
    }
    const { status, cuerpo } = await obtener('/api/cifras');

    expect(status).toBe(200);
    expect(cuerpo).toEqual({
      proyectosActivos: 0,
      colectivos: 0,
      colaboradoras: 0,
      colaboraciones: 0,
    });
  });
});
