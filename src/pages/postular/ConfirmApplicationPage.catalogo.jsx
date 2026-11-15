import { HttpResponse, http } from 'msw';
import MuestraDePantalla from '../../catalogo/MuestraDePantalla.jsx';
import { sesionColaboradora, sesionColectivo } from '../../layout/muestras.js';
import { escenarios, ID } from '../../mocks';
import { crearId } from '../../mocks/fixtures/ids.js';
import ConfirmApplicationPage from './ConfirmApplicationPage.jsx';
import { rutaDelFormulario } from './motivos.js';

/*
 * Vista de estados de la confirmación de postulación (N-204). Cada variante dibuja la pantalla de la ruta
 * (ConfirmApplicationPage, tal como va en la app) dentro de <MuestraDePantalla> (src/catalogo/MuestraDePantalla.jsx):
 * su propio router en la URL del formulario, su propia caché, su sesión y sus handlers de MSW, que se dan de alta al
 * montarse y de baja al desmontarse. Pide por los hooks reales de src/api (MSW y no una caché precargada) para que
 * se vean de verdad el esqueleto, el error de red y los 403, 404 y 409.
 *
 * Los handlers de MSW siguen siendo uno solo para todo el catálogo: dos variantes montadas a la vez con handlers
 * para la MISMA ruta se pisan (gana la última). Por eso ninguna variante depende de otra ni del orden en que se abren:
 *  - Cada estado de la CARGA usa su propio id de proyecto, que solo existe en esa variante (crearId('proyecto', 90xx)),
 *    así un handler que cuelga o falla no toca a las demás.
 *  - Los estados del ENVÍO usan los proyectos de los fixtures, que no cambian al leerlos. «Ya hay una postulación
 *    en curso» y «Habilidades que no alcanzan» son 409 y 422 reales de los mocks y no guardan nada. El envío que
 *    sale bien y el corte de red se simulan con un handler que mira el `perfilId` del cuerpo y, si no es el suyo,
 *    deja pasar el pedido al handler de base: no escriben en la base de los mocks y se pueden repetir sin que
 *    la próxima variante vea otra cosa. El filtro por perfil sigue haciendo falta: «Ya hay una postulación en
 *    curso» y «Corte al enviar» comparten el proyecto de turnos.
 *  - La sesión de los mocks (`sesionMock`) es global: solo la ponen las variantes que piden datos privados, y todas
 *    la ponen igual (una persona que colabora).
 */

const PATRON = '/proyectos/:id/postular/:perfilId';

const SIN_LIMITE_NI_CUPO = {
  proyectoId: ID.proyecto.feriaVendimia,
  perfilId: ID.perfil.feriaFrontend,
};

// Ids que solo existen en una variante (ninguno está en los fixtures)
const ID_CARGANDO = crearId('proyecto', 9001);
const ID_RED = crearId('proyecto', 9002);
const ID_SIN_PERMISO = crearId('proyecto', 9003);
const ID_SESION_VENCIDA = crearId('proyecto', 9004);
const ID_INEXISTENTE = crearId('proyecto', 9005);
const ID_DE_PERFIL = crearId('perfil', 9001);

const rutaDelProyecto = (id) => `/api/proyectos/${id}`;
const rutaDePostular = (id) => `/api/proyectos/${id}/postulaciones`;

/**
 * Un POST de postulación que solo atiende un perfil. Para cualquier otro devuelve `undefined` y MSW sigue con el
 * próximo handler (el de base, con los fixtures).
 */
function postularSoloPerfil(proyectoId, perfilId, responder) {
  return http.post(rutaDePostular(proyectoId), async ({ request }) => {
    const cuerpo = await request
      .clone()
      .json()
      .catch(() => ({}));
    if (cuerpo.perfilId !== perfilId) return undefined;
    return responder(cuerpo);
  });
}

// 201 como el del backend, sin guardar nada. Lo que lee la pantalla es el estado
const envioSimulado = postularSoloPerfil(
  SIN_LIMITE_NI_CUPO.proyectoId,
  SIN_LIMITE_NI_CUPO.perfilId,
  (cuerpo) =>
    HttpResponse.json(
      {
        id: crearId('colaboracion', 9001),
        estado: 'PENDIENTE',
        fechaPostulacion: new Date().toISOString(),
        fechaInicio: null,
        fechaFin: null,
        motivoBaja: null,
        bajaPor: null,
        anonima: cuerpo.anonima === true,
        proyecto: { id: SIN_LIMITE_NI_CUPO.proyectoId },
        perfil: { id: SIN_LIMITE_NI_CUPO.perfilId },
        colaboradora: null,
      },
      { status: 201 }
    )
);

// Turnos del comedor, perfil de diseño (sin cupo): el pedido se corta sin respuesta
const cortePorLaRed = postularSoloPerfil(ID.proyecto.turnos, ID.perfil.turnosDiseno, () =>
  HttpResponse.error()
);

// Variante común: una persona que colabora (Ana) en un proyecto y un perfil de los fixtures
function comoAna({ proyectoId, perfilId, handlers }) {
  return () => (
    <MuestraDePantalla
      ruta={rutaDelFormulario(proyectoId, perfilId)}
      patron={PATRON}
      usuario={sesionColaboradora}
      sesionMock="colaboradora"
      handlers={handlers}
    >
      <ConfirmApplicationPage />
    </MuestraDePantalla>
  );
}

export default {
  titulo: 'Confirmación de postulación',
  grupo: 'Pantallas',
  descripcion:
    'Ruta /proyectos/:id/postular/:perfilId (N-204, D8). Una sola pantalla, sin pasos: resumen del perfil, qué se comparte y cuándo, casilla de postulación anónima y botón «Postularme a ‹perfil›». Cada variante arma su escenario con MSW; el envío que sale bien está simulado y no guarda nada.',
  variantes: [
    {
      nombre: 'Con datos',
      descripcion:
        'Perfil abierto y sin límite de lugares, con una persona que colabora con sesión. Tocá el botón para ver «Postulación enviada» (respuesta simulada).',
      render: comoAna({ ...SIN_LIMITE_NI_CUPO, handlers: [envioSimulado] }),
    },
    {
      nombre: 'Vacío: el perfil no existe',
      descripcion: 'El proyecto existe, pero el perfil del enlace no está en él.',
      render: comoAna({ proyectoId: ID.proyecto.feriaVendimia, perfilId: ID_DE_PERFIL }),
    },
    {
      nombre: 'Cargando',
      descripcion:
        'La respuesta no llega: el título está y la región queda ocupada (esqueleto a los 300 ms).',
      render: comoAna({
        proyectoId: ID_CARGANDO,
        perfilId: SIN_LIMITE_NI_CUPO.perfilId,
        handlers: [escenarios.cargando(rutaDelProyecto(ID_CARGANDO))],
      }),
    },
    {
      nombre: 'Error de red',
      descripcion: 'Sin conexión al cargar: aviso con «Reintentar».',
      render: comoAna({
        proyectoId: ID_RED,
        perfilId: SIN_LIMITE_NI_CUPO.perfilId,
        handlers: [escenarios.errorDeRed(rutaDelProyecto(ID_RED))],
      }),
    },
    {
      nombre: 'Sin permiso (403)',
      render: comoAna({
        proyectoId: ID_SIN_PERMISO,
        perfilId: SIN_LIMITE_NI_CUPO.perfilId,
        handlers: [escenarios.sinPermiso(rutaDelProyecto(ID_SIN_PERMISO))],
      }),
    },
    {
      nombre: 'No existe (404)',
      descripcion: 'Un id de proyecto que no está.',
      render: comoAna({ proyectoId: ID_INEXISTENTE, perfilId: SIN_LIMITE_NI_CUPO.perfilId }),
    },
    {
      nombre: 'Sesión vencida (401)',
      descripcion: 'El ingreso lleva a esta misma pantalla con ?volver=.',
      render: comoAna({
        proyectoId: ID_SESION_VENCIDA,
        perfilId: SIN_LIMITE_NI_CUPO.perfilId,
        handlers: [escenarios.sinSesion(rutaDelProyecto(ID_SESION_VENCIDA))],
      }),
    },
    {
      nombre: 'Sin sesión',
      descripcion: 'Lleva a ingresar con ?volver=. No pide nada a la API.',
      render: () => (
        <MuestraDePantalla
          ruta={rutaDelFormulario(SIN_LIMITE_NI_CUPO.proyectoId, SIN_LIMITE_NI_CUPO.perfilId)}
          patron={PATRON}
        >
          <ConfirmApplicationPage />
        </MuestraDePantalla>
      ),
    },
    {
      nombre: 'Cuenta de colectivo',
      descripcion: 'Una cuenta que no es de una persona que colabora no puede postularse.',
      render: () => (
        <MuestraDePantalla
          ruta={rutaDelFormulario(SIN_LIMITE_NI_CUPO.proyectoId, SIN_LIMITE_NI_CUPO.perfilId)}
          patron={PATRON}
          usuario={sesionColectivo}
        >
          <ConfirmApplicationPage />
        </MuestraDePantalla>
      ),
    },
    {
      nombre: 'Cupo completo',
      descripcion: 'Todos los lugares del perfil están ocupados: se dice por qué y no hay botón.',
      render: comoAna({
        proyectoId: ID.proyecto.mapaHuertas,
        perfilId: ID.perfil.mapaFrontend,
      }),
    },
    {
      nombre: 'Búsqueda cerrada',
      descripcion: 'El colectivo cerró la convocatoria: sin botón y con el motivo.',
      render: comoAna({
        proyectoId: ID.proyecto.catalogoBibliotecas,
        perfilId: ID.perfil.bibliotecasBackend,
      }),
    },
    {
      nombre: 'Convocatoria vencida',
      descripcion: 'Pasó la fecha de cierre.',
      render: comoAna({
        proyectoId: ID.proyecto.donaciones,
        perfilId: ID.perfil.donacionesFrontend,
      }),
    },
    {
      nombre: 'Proyecto pausado',
      render: comoAna({
        proyectoId: ID.proyecto.calidadDelAgua,
        perfilId: ID.perfil.aguaDatos,
      }),
    },
    {
      nombre: 'Proyecto cancelado',
      render: comoAna({
        proyectoId: ID.proyecto.reservasDelSalon,
        perfilId: ID.perfil.reservasMobile,
      }),
    },
    {
      nombre: 'Proyecto finalizado',
      render: comoAna({
        proyectoId: ID.proyecto.portalCooperativas,
        perfilId: ID.perfil.portalFrontend,
      }),
    },
    {
      nombre: 'Ya hay una postulación en curso',
      descripcion:
        'Tocá el botón: la persona ya está aceptada en este perfil y la API responde 409 (POSTULACION_EN_CURSO). Es un error real de los mocks y no guarda nada.',
      render: comoAna({
        proyectoId: ID.proyecto.turnos,
        perfilId: ID.perfil.turnosFrontend,
      }),
    },
    {
      nombre: 'Habilidades que no alcanzan',
      descripcion:
        'Tocá el botón: la persona no tiene la habilidad que pide el perfil y la API responde 422 (HABILIDAD_INCOMPATIBLE).',
      render: comoAna({
        proyectoId: ID.proyecto.mapaHuertas,
        perfilId: ID.perfil.mapaDatos,
      }),
    },
    {
      nombre: 'Corte al enviar',
      descripcion:
        'Tocá el botón: el pedido se corta sin respuesta. No se afirma que se guardó ni que no, y se puede volver a intentar.',
      render: comoAna({
        proyectoId: ID.proyecto.turnos,
        perfilId: ID.perfil.turnosDiseno,
        handlers: [cortePorLaRed],
      }),
    },
  ],
};
