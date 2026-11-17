import { http, HttpResponse } from 'msw';
import MuestraDePantalla from '../../catalogo/MuestraDePantalla.jsx';
import { sesionColaboradora } from '../../layout/muestras.js';
import { Rol } from '../../lib/enums.js';
import { enCantidad, escenarios } from '../../mocks/escenarios.js';
import { db } from '../../mocks/estado.js';
import { crearId, ID } from '../../mocks/fixtures/ids.js';
import { ordenarPorFecha, paginar } from '../../mocks/respuestas.js';
import { mensajeDTO } from '../../mocks/serializadores.js';
import Inbox from './Inbox.jsx';

/*
 * Vista de estados de la bandeja (/catalogo, N-108), con <MuestraDePantalla> (src/catalogo/MuestraDePantalla.jsx).
 * Cada variante es la pantalla real con sus hooks de src/api. Se eligió MSW (no una caché precargada): una caché no
 * puede mostrar un «Reintentar» que vuelve a fallar ni marcar leído, y MSW sí, con los mismos handlers que usan los
 * tests.
 *
 * /catalogo dibuja todas las variantes de la entrada a la vez y comparten un solo worker. Los `handlers` de cada
 * muestra se dan de alta al montarse y de baja al desmontarse, pero dos para la MISMA ruta se pisan (gana la última).
 * Por eso cada variante trabaja con su propia persona (un colaboradoraId distinto, en la sesión del front y en la
 * ruta de sus handlers) y ninguna toca la ruta de otra.
 *   - «Con datos» usa los fixtures de Ana con los handlers de base (y la sesión simulada de Ana: `sesionMock`).
 *   - Las que necesitan más datos o un fallo de un solo pedido usan una bandeja en memoria (con su propio estado) y
 *     le anteponen el escenario de src/mocks/escenarios.js.
 * La página sale de ?pagina= de la ruta de cada muestra, y el paginador la cambia solo en esa muestra.
 */

const idDePersona = (numero) => crearId('colaboradora', 9000 + numero);
const rutaLista = (id) => `/api/colaboradoras/${id}/mensajes`;
const rutaMensaje = (id) => `${rutaLista(id)}/:mensajeId`;
const rutaNoLeidos = (id) => `${rutaLista(id)}/no-leidos`;

const usuarioDe = (id, rol = Rol.COLABORADORA) => ({
  id: crearId('usuario', 9000),
  email: 'persona@mail.example',
  rol,
  colectivoId: null,
  colaboradoraId: rol === Rol.COLABORADORA ? id : null,
  nombre: 'Ana',
});

/**
 * Una bandeja con su propio estado: lista (con ?leido=, ?pagina= y ?limite=), contador de no leídos (X-11) y
 * marcar leído o no leído (PATCH), para una persona de las de arriba. `mensajes` son DTO de mensajeDTO.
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
    http.get(rutaNoLeidos(id), () =>
      HttpResponse.json({ total: actuales.filter((mensaje) => !mensaje.leido).length })
    ),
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
const variosMensajes = () =>
  enCantidad(deAna(), 14).map((mensaje, i) => ({
    ...mensaje,
    fecha: new Date(Date.UTC(2026, 10, 14 - i, 12)).toISOString(),
    leido: i >= 3,
  }));

/** La bandeja de la persona número `persona`: la pantalla tal como va en la app, con los handlers de esa variante. */
function Bandeja({ persona, handlers, usuario = usuarioDe(idDePersona(persona)), sesionMock }) {
  return (
    <MuestraDePantalla
      ruta="/mensajes"
      usuario={usuario}
      handlers={handlers}
      sesionMock={sesionMock}
    >
      <Inbox />
    </MuestraDePantalla>
  );
}

export default {
  titulo: 'Bandeja de mensajes',
  grupo: 'Pantallas',
  descripcion:
    'Pantalla de /mensajes (N-206, D29) en cada estado, con MSW. Cada variante usa una persona distinta y su propia URL, así que se pueden ver todas a la vez.',
  variantes: [
    {
      nombre: 'Con datos',
      descripcion:
        'Los mensajes de Ana: dos sin leer (punto, negrita y «Sin leer» en texto) y dos leídos. Al abrir uno sin leer se marca leído y el contador baja; en uno leído y abierto, «Marcar como no leído» lo cierra, lleva el foco a su fila y el contador sube. Cambia los datos de los fixtures de esta sesión de /catalogo; se restablecen al recargar.',
      render: () => <Bandeja usuario={sesionColaboradora} sesionMock="colaboradora" />,
    },
    {
      nombre: 'Con varias páginas',
      descripcion:
        '14 mensajes: «Mostrando 1 a 10 de 14 mensajes» y paginador. El paginador cambia la página solo en esta muestra (?pagina= de su propia ruta).',
      render: () => (
        <Bandeja persona={1} handlers={bandejaEnMemoria(idDePersona(1), variosMensajes())} />
      ),
    },
    {
      nombre: 'Vacío',
      descripcion: 'Todavía no hay mensajes: dice qué significa y ofrece explorar proyectos.',
      render: () => (
        <Bandeja persona={2} handlers={[escenarios.vacio(rutaLista(idDePersona(2)))]} />
      ),
    },
    {
      nombre: 'Cargando',
      descripcion:
        'La respuesta no llega nunca: esqueleto después de 300 ms, con la región ocupada.',
      render: () => (
        <Bandeja persona={3} handlers={[escenarios.cargando(rutaLista(idDePersona(3)))]} />
      ),
    },
    {
      nombre: 'Error de red',
      descripcion:
        'Banner con la frase y «Reintentar». Acá la red sigue caída, así que vuelve a fallar.',
      render: () => (
        <Bandeja persona={4} handlers={[escenarios.errorDeRed(rutaLista(idDePersona(4)))]} />
      ),
    },
    {
      nombre: 'Sin permiso (403)',
      descripcion:
        'El pedido responde 403: dice que no tiene permiso y ofrece volver o ingresar con otra cuenta.',
      render: () => (
        <Bandeja persona={5} handlers={[escenarios.sinPermiso(rutaLista(idDePersona(5)))]} />
      ),
    },
    {
      nombre: 'No existe (404)',
      descripcion:
        'El pedido responde 404: dice que no encontró la bandeja y ofrece un camino de vuelta.',
      render: () => (
        <Bandeja persona={6} handlers={[escenarios.noEncontrado(rutaLista(idDePersona(6)))]} />
      ),
    },
    {
      nombre: 'Sesión vencida (401)',
      descripcion:
        'Si un 401 llega a la pantalla, lleva a ingresar de nuevo. El enganche global del 401 es de X-09.',
      render: () => (
        <Bandeja persona={7} handlers={[escenarios.sinSesion(rutaLista(idDePersona(7)))]} />
      ),
    },
    {
      nombre: 'Sin sesión',
      descripcion:
        'No hay usuario: no pide nada y dice que hay que ingresar. La redirección es de RutaPrivada (X-09).',
      render: () => <Bandeja usuario={null} />,
    },
    {
      nombre: 'Cuenta de un colectivo',
      descripcion: 'Con otro rol no hay bandeja: no pide nada y lleva al inicio de su rol.',
      render: () => <Bandeja usuario={usuarioDe(null, Rol.COLECTIVO)} />,
    },
    {
      nombre: 'Falla al marcar como leído',
      descripcion:
        'Abrí un mensaje sin leer: el pedido se corta, el mensaje sigue sin leer y un Banner dice que no se sabe si se guardó, con «Volver a marcar como leído».',
      render: () => (
        <Bandeja
          persona={8}
          handlers={[
            escenarios.errorDeRed(rutaMensaje(idDePersona(8)), { metodo: 'patch' }),
            ...bandejaEnMemoria(idDePersona(8), deAna()),
          ]}
        />
      ),
    },
    {
      nombre: 'Falla al marcar como no leído',
      descripcion:
        'Abrí un mensaje leído y tocá «Marcar como no leído»: el pedido se corta, el mensaje sigue leído y abierto, el foco queda en el botón y un Banner ofrece «Volver a marcar como no leído».',
      render: () => (
        <Bandeja
          persona={10}
          handlers={[
            escenarios.errorDeRed(rutaMensaje(idDePersona(10)), { metodo: 'patch' }),
            ...bandejaEnMemoria(idDePersona(10), deAna()),
          ]}
        />
      ),
    },
  ],
};
