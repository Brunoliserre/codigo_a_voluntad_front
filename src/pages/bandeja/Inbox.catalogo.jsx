import { http, HttpResponse } from 'msw';
import { useEffect, useState } from 'react';
import { Rol } from '../../lib/enums.js';
import { entrarComo, escenarios, ID } from '../../mocks';
import { db } from '../../mocks/estado.js';
import { crearId } from '../../mocks/fixtures/ids.js';
import { ordenarPorFecha, paginar } from '../../mocks/respuestas.js';
import { mensajeDTO } from '../../mocks/serializadores.js';
import SesionProvider from '../../sesion/SesionProvider.jsx';
import Inbox from './Inbox.jsx';

/*
 * Vista de estados de la bandeja (/catalogo, N-108). Cada variante es la pantalla real con sus hooks de src/api,
 * sin ninguna otra pieza de datos. Se eligió MSW (no un QueryClient precargado): un QueryClient no puede mostrar
 * «cargando» ni un error de red sin pedir nada, y MSW sí, con los mismos handlers que usan los tests.
 *
 * Cómo se evita depender del orden en que se abren las variantes: /catalogo dibuja todas las variantes de la entrada
 * a la vez y comparten un solo service worker. Por eso cada una trabaja con su propia persona (un colaboradoraId
 * distinto, en la URL y en la sesión del front) y registra los handlers de esa URL al montarse, antes de dibujar la
 * pantalla. Ninguna toca la ruta de otra. Cada muestra ya tiene su propio QueryClient (Catalog.jsx).
 *   - «Con datos» usa los fixtures de Ana con los handlers de base (y la sesión simulada de Ana).
 *   - Las que necesitan más datos o un fallo de un solo pedido usan una bandeja en memoria (con su propio estado) y
 *     le anteponen el escenario de src/mocks/escenarios.js.
 * La página lee ?pagina= de la URL del catálogo: la que se elija vale para todas las variantes de la vista.
 * En los tests el servidor es el de msw/node; en el navegador, el worker (mismo criterio que src/catalogo/cargar.js).
 */

const cargarMocks = () =>
  import.meta.env.MODE === 'test'
    ? import('../../mocks/server.js').then((modulo) => modulo.server)
    : import('../../mocks/browser.js').then((modulo) => modulo.worker);

const idDePersona = (numero) => crearId('colaboradora', 9000 + numero);
const rutaLista = (id) => `/api/colaboradoras/${id}/mensajes`;
const rutaMensaje = (id) => `${rutaLista(id)}/:mensajeId`;

const usuarioDe = (id, rol = Rol.COLABORADORA) => ({
  id: crearId('usuario', 9000),
  email: 'persona@mail.example',
  rol,
  colectivoId: null,
  colaboradoraId: rol === Rol.COLABORADORA ? id : null,
  nombre: 'Ana',
});

/** Muestra el escenario recién cuando los handlers ya están registrados: así la primera consulta ya los usa. */
function Escenario({ usuario, preparar }) {
  const [listo, setListo] = useState(!preparar);

  useEffect(() => {
    if (!preparar) return undefined;
    let vigente = true;
    cargarMocks().then((mocks) => {
      preparar(mocks);
      if (vigente) setListo(true);
    });
    return () => {
      vigente = false;
    };
  }, [preparar]);

  return (
    <SesionProvider usuario={usuario}>
      {listo ? <Inbox nivelTitulo={3} conTituloDeDocumento={false} /> : null}
    </SesionProvider>
  );
}

/**
 * Una bandeja con su propio estado: lista (con ?leido=, ?pagina= y ?limite=) y marcar leído (PATCH), para una
 * persona de las de arriba. `mensajes` son DTO de mensajeDTO.
 */
function bandejaEnMemoria(id, mensajes) {
  const actuales = mensajes.map((mensaje) => ({ ...mensaje }));
  return [
    http.get(rutaLista(id), ({ request }) => {
      const consulta = new URL(request.url).searchParams;
      const pagina = Number(consulta.get('pagina') ?? 1);
      const limite = Number(consulta.get('limite') ?? 10);
      const leido = consulta.get('leido');
      const filtrados =
        leido === null ? actuales : actuales.filter((mensaje) => String(mensaje.leido) === leido);
      return HttpResponse.json(paginar(filtrados, { pagina, limite }));
    }),
    http.patch(rutaMensaje(id), async ({ request, params }) => {
      const { leido } = await request.json();
      const mensaje = actuales.find((candidato) => candidato.id === params.mensajeId);
      if (!mensaje) return HttpResponse.json({ codigo: 'NO_ENCONTRADO' }, { status: 404 });
      mensaje.leido = leido;
      return HttpResponse.json(mensaje);
    }),
  ];
}

// Los mensajes de los fixtures de Ana, del más nuevo al más viejo (los mismos que ve «Con datos»)
const deAna = () =>
  ordenarPorFecha(db.mensajes.filter((m) => m.colaboradoraId === ID.colaboradora.ana)).map(
    mensajeDTO
  );

// 14 mensajes: dos páginas, con los tres más nuevos sin leer
const variosMensajes = () => {
  const modelos = deAna();
  return Array.from({ length: 14 }, (_, i) => ({
    ...modelos[i % modelos.length],
    id: crearId('mensaje', 9000 + i),
    fecha: new Date(Date.UTC(2026, 10, 14 - i, 12)).toISOString(),
    leido: i >= 3,
  }));
};

const conDatos = () => entrarComo('colaboradora');
const variasPaginas = (mocks) => mocks.use(...bandejaEnMemoria(idDePersona(1), variosMensajes()));
const vacio = (mocks) => mocks.use(escenarios.vacio(rutaLista(idDePersona(2))));
const cargando = (mocks) => mocks.use(escenarios.cargando(rutaLista(idDePersona(3))));
const errorDeRed = (mocks) => mocks.use(escenarios.errorDeRed(rutaLista(idDePersona(4))));
const sinPermiso = (mocks) => mocks.use(escenarios.sinPermiso(rutaLista(idDePersona(5))));
const noExiste = (mocks) => mocks.use(escenarios.noEncontrado(rutaLista(idDePersona(6))));
const sesionVencida = (mocks) => mocks.use(escenarios.sinSesion(rutaLista(idDePersona(7))));
const fallaAlMarcar = (mocks) =>
  mocks.use(
    escenarios.errorDeRed(rutaMensaje(idDePersona(8)), { metodo: 'patch' }),
    ...bandejaEnMemoria(idDePersona(8), deAna())
  );

const ANA = {
  id: ID.usuario.colaboradoraAna,
  email: 'ana@mail.com',
  rol: Rol.COLABORADORA,
  colectivoId: null,
  colaboradoraId: ID.colaboradora.ana,
  nombre: 'Ana',
};

export default {
  titulo: 'Bandeja de mensajes',
  grupo: 'Pantallas',
  descripcion:
    'Pantalla de /mensajes (N-206, D29) en cada estado, con MSW. Cada variante usa una persona distinta, así que se pueden ver todas a la vez.',
  variantes: [
    {
      nombre: 'Con datos',
      descripcion:
        'Los mensajes de Ana: dos sin leer (punto, negrita y «Sin leer» en texto) y dos leídos. Al abrir uno sin leer se marca leído y el contador baja. Cambia los datos de los fixtures de esta sesión de /catalogo; se restablecen al recargar.',
      render: () => <Escenario usuario={ANA} preparar={conDatos} />,
    },
    {
      nombre: 'Con varias páginas',
      descripcion:
        '14 mensajes: «Mostrando 1 a 10 de 14 mensajes» y paginador. La página sale de ?pagina= en la URL.',
      render: () => <Escenario usuario={usuarioDe(idDePersona(1))} preparar={variasPaginas} />,
    },
    {
      nombre: 'Vacío',
      descripcion: 'Todavía no hay mensajes: dice qué significa y ofrece explorar proyectos.',
      render: () => <Escenario usuario={usuarioDe(idDePersona(2))} preparar={vacio} />,
    },
    {
      nombre: 'Cargando',
      descripcion:
        'La respuesta no llega nunca: esqueleto después de 300 ms, con la región ocupada.',
      render: () => <Escenario usuario={usuarioDe(idDePersona(3))} preparar={cargando} />,
    },
    {
      nombre: 'Error de red',
      descripcion:
        'Banner con la frase y «Reintentar». Acá la red sigue caída, así que vuelve a fallar.',
      render: () => <Escenario usuario={usuarioDe(idDePersona(4))} preparar={errorDeRed} />,
    },
    {
      nombre: 'Sin permiso (403)',
      descripcion:
        'El pedido responde 403: dice que no tiene permiso y ofrece volver o ingresar con otra cuenta.',
      render: () => <Escenario usuario={usuarioDe(idDePersona(5))} preparar={sinPermiso} />,
    },
    {
      nombre: 'No existe (404)',
      descripcion:
        'El pedido responde 404: dice que no encontró la bandeja y ofrece un camino de vuelta.',
      render: () => <Escenario usuario={usuarioDe(idDePersona(6))} preparar={noExiste} />,
    },
    {
      nombre: 'Sesión vencida (401)',
      descripcion:
        'Si un 401 llega a la pantalla, lleva a ingresar de nuevo. El enganche global del 401 es de X-09.',
      render: () => <Escenario usuario={usuarioDe(idDePersona(7))} preparar={sesionVencida} />,
    },
    {
      nombre: 'Sin sesión',
      descripcion:
        'No hay usuario: no pide nada y dice que hay que ingresar. La redirección es de RutaPrivada (X-09).',
      render: () => <Escenario usuario={null} />,
    },
    {
      nombre: 'Cuenta de un colectivo',
      descripcion: 'Con otro rol no hay bandeja: no pide nada y lleva al inicio de su rol.',
      render: () => <Escenario usuario={usuarioDe(null, Rol.COLECTIVO)} />,
    },
    {
      nombre: 'Falla al marcar como leído',
      descripcion:
        'Abrí un mensaje sin leer: el pedido se corta, el mensaje sigue sin leer y un Banner dice que no se sabe si se guardó, con «Volver a marcar como leído».',
      render: () => <Escenario usuario={usuarioDe(idDePersona(8))} preparar={fallaAlMarcar} />,
    },
  ],
};
