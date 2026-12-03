import { describe, expect, test } from 'vitest';
import { ID } from './fixtures/index.js';
import { obtener, pedir } from './pedir.js';
import { entrarComo, salir } from './sesion.js';

// Los mocks de GET /proyectos y GET /colectivos/:id/proyectos responden lo mismo que el backend con
// `feat/orden-de-proyectos` (órdenes titulo, avance y cierre) y `feat/pendientes-en-proyecto` (`pendientes` solo
// para el colectivo dueño). Los datos son los de los fixtures: ocho proyectos, uno por colectivo.

const titulos = (cuerpo) => cuerpo.resultados.map((p) => p.titulo);
const delColectivo = (id, consulta = '') => `/api/colectivos/${id}/proyectos${consulta}`;

describe('orden de los proyectos: titulo, avance y cierre', () => {
  // Alta (la tabla): turnos, mapa, catálogo, donaciones, agua, reservas, portal, feria. `recientes` es al revés
  const RECIENTES = [
    'Tablero de la feria de la vendimia',
    'Portal de la cooperativa',
    'Reservas del salón vecinal',
    'Alertas de calidad del agua',
    'Registro de donaciones',
    'Catálogo compartido de bibliotecas populares',
    'Mapa de huertas comunitarias',
    'Sistema de turnos para el comedor',
  ];

  test('recientes (por defecto) y antiguos siguen el orden de alta', async () => {
    expect(titulos((await obtener('/api/proyectos')).cuerpo)).toEqual(RECIENTES);
    expect(titulos((await obtener('/api/proyectos?orden=recientes')).cuerpo)).toEqual(RECIENTES);
    expect(titulos((await obtener('/api/proyectos?orden=antiguos')).cuerpo)).toEqual(
      [...RECIENTES].reverse()
    );
  });

  test('titulo va de la A a la Z sin distinguir mayúsculas ni acentos', async () => {
    const { cuerpo } = await obtener('/api/proyectos?orden=titulo');

    expect(titulos(cuerpo)).toEqual([
      'Alertas de calidad del agua',
      'Catálogo compartido de bibliotecas populares',
      'Mapa de huertas comunitarias',
      'Portal de la cooperativa',
      'Registro de donaciones',
      'Reservas del salón vecinal',
      'Sistema de turnos para el comedor',
      'Tablero de la feria de la vendimia',
    ]);
  });

  test('avance pone primero al que más avanzó (su último logro) y desempata por el más reciente', async () => {
    const { cuerpo } = await obtener('/api/proyectos?orden=avance');

    expect(cuerpo.resultados.map((p) => [p.titulo, p.porcentajeActual])).toEqual([
      ['Portal de la cooperativa', 100],
      ['Mapa de huertas comunitarias', 60],
      ['Sistema de turnos para el comedor', 45],
      ['Alertas de calidad del agua', 35],
      ['Tablero de la feria de la vendimia', 0],
      ['Reservas del salón vecinal', 0],
      ['Registro de donaciones', 0],
      ['Catálogo compartido de bibliotecas populares', 0],
    ]);
  });

  test('cierre: primero el que cierra antes la búsqueda de un perfil abierto, después los que buscan sin fecha y al final los que ya no buscan', async () => {
    const { cuerpo } = await obtener('/api/proyectos?orden=cierre');

    expect(titulos(cuerpo)).toEqual([
      'Mapa de huertas comunitarias', // un perfil cierra en 2030
      'Tablero de la feria de la vendimia', // busca sin fecha, del más reciente al más antiguo
      'Sistema de turnos para el comedor',
      'Portal de la cooperativa', // ningún perfil busca (cerrada, vencida o finalizado), por alta
      'Reservas del salón vecinal',
      'Alertas de calidad del agua',
      'Registro de donaciones', // venció el 31/03/2026
      'Catálogo compartido de bibliotecas populares',
    ]);
  });

  test('las páginas no repiten ni pierden resultados con ningún orden', async () => {
    for (const orden of ['titulo', 'avance', 'cierre']) {
      const completo = titulos((await obtener(`/api/proyectos?orden=${orden}`)).cuerpo);
      const paginas = [];
      for (const pagina of [1, 2, 3]) {
        const { cuerpo } = await obtener(`/api/proyectos?orden=${orden}&limite=3&pagina=${pagina}`);
        paginas.push(...titulos(cuerpo));
      }

      expect(paginas).toEqual(completo);
    }
  });

  test('GET /colectivos/:id/proyectos acepta los mismos órdenes', async () => {
    const { status, cuerpo } = await obtener(delColectivo(ID.colectivo.comedor, '?orden=avance'));

    expect(status).toBe(200);
    expect(titulos(cuerpo)).toEqual(['Sistema de turnos para el comedor']);
  });
});

describe('pendientes: solo el colectivo dueño las ve', () => {
  // turnos (Comedor) tiene 2 pendientes entre aceptadas, rechazada, cancelada y finalizada; mapaHuertas (Huerta), 1
  test('el dueño ve cuántas postulaciones PENDIENTE tiene cada proyecto', async () => {
    entrarComo('colectivo');

    const { cuerpo } = await obtener(delColectivo(ID.colectivo.comedor));

    expect(cuerpo.resultados[0]).toMatchObject({ id: ID.proyecto.turnos, pendientes: 2 });
  });

  test('un proyecto del dueño sin pendientes informa 0, nunca null', async () => {
    entrarComo('colectivo');
    const nuevo = await pedir('POST', '/api/proyectos', {
      titulo: 'Agenda',
      descripcion: 'Una agenda',
      perfiles: [
        {
          descripcion: 'Frontend',
          compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 4 },
          modalidades: ['GRATUITA'],
          habilidadesRequeridasIds: [ID.habilidad.react],
        },
      ],
    });

    const { cuerpo } = await obtener(delColectivo(ID.colectivo.comedor));

    const agenda = cuerpo.resultados.find((p) => p.id === nuevo.cuerpo.id);
    expect(agenda.pendientes).toBe(0);
  });

  test('otro colectivo, una colaboradora o nadie no ven el campo', async () => {
    for (const quien of ['otroColectivo', 'colaboradora']) {
      entrarComo(quien);
      const { cuerpo } = await obtener(delColectivo(ID.colectivo.comedor));

      expect(cuerpo.resultados[0]).not.toHaveProperty('pendientes');
    }
    salir();
    const sinSesion = await obtener(delColectivo(ID.colectivo.comedor));

    expect(sinSesion.cuerpo.resultados[0]).not.toHaveProperty('pendientes');
  });

  test('cada colectivo ve las suyas', async () => {
    entrarComo('otroColectivo');

    const { cuerpo } = await obtener(delColectivo(ID.colectivo.huerta));

    expect(cuerpo.resultados[0]).toMatchObject({ id: ID.proyecto.mapaHuertas, pendientes: 1 });
  });

  test('GET /proyectos/:id lo trae para el dueño y no para los demás', async () => {
    entrarComo('colectivo');
    const propio = await obtener(`/api/proyectos/${ID.proyecto.turnos}`);
    entrarComo('otroColectivo');
    const ajeno = await obtener(`/api/proyectos/${ID.proyecto.turnos}`);
    salir();
    const sinSesion = await obtener(`/api/proyectos/${ID.proyecto.turnos}`);

    expect(propio.cuerpo.pendientes).toBe(2);
    expect(ajeno.cuerpo).not.toHaveProperty('pendientes');
    expect(sinSesion.cuerpo).not.toHaveProperty('pendientes');
  });

  test('el listado general no lo trae, ni siquiera para el dueño', async () => {
    entrarComo('colectivo');

    const { cuerpo } = await obtener('/api/proyectos');

    for (const proyecto of cuerpo.resultados) expect(proyecto).not.toHaveProperty('pendientes');
  });
});
