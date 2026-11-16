import { claves } from '../../../api/claves.js';
import { consultaDeProyectos } from '../../../api/proyectos.js';
import MuestraDePantalla from '../../../catalogo/MuestraDePantalla.jsx';
import {
  errorDeMuestra,
  ponerCargando,
  ponerDatos,
  ponerError,
} from '../../../catalogo/estadosDeConsulta.js';
import { sesionColectivo } from '../../../layout/muestras.js';
import { db } from '../../../mocks/estado.js';
import { ID } from '../../../mocks/fixtures/index.js';
import { paginar } from '../../../mocks/respuestas.js';
import { colaboradoraDTO, proyectoDTO } from '../../../mocks/serializadores.js';
import { FILTROS_PROYECTOS_ACTIVOS } from '../filtrosDeBuscarPersonas.js';
import SendMessage from './SendMessage.jsx';

/*
 * Vista de estados de Enviar mensaje (ficha bruno-enviar-mensaje.md, N-108). Cada variante es la pantalla real dentro
 * de <MuestraDePantalla> con el patrón /colaboradoras/:id/mensaje, la sesión del Comedor Alegre y su caché precargada
 * SIN RED. Al enviar, responde MSW. La columna derecha (la tarjeta y lo que va a ver la persona) se ve solo con la
 * ventana ancha (64em o más).
 */

const COLECTIVO_ID = sesionColectivo.colectivoId;
const persona = (id) => colaboradoraDTO(db.colaboradoras.find((c) => c.id === id));
const claveDeProyectosActivos = () =>
  claves.proyectos.deColectivo(COLECTIVO_ID, consultaDeProyectos(FILTROS_PROYECTOS_ACTIVOS));
const activosDelComedor = () =>
  db.proyectos
    .filter((p) => p.colectivoId === COLECTIVO_ID && p.estado === 'ACTIVO')
    .map(proyectoDTO);
const DOS_PROYECTOS = () => [
  ...activosDelComedor(),
  {
    ...activosDelComedor()[0],
    id: 'muestra-otro-proyecto',
    titulo: 'Padrón de familias',
    perfiles: [],
  },
];

/**
 * La función `preparar` de una variante. Opciones:
 * - `proyectos`: los proyectos activos del colectivo (por defecto, los del Comedor en los fixtures: uno solo).
 * - `cargando` o `conError`: la persona, en lugar de sus datos.
 */
function precargar(id, { proyectos, cargando, conError }) {
  return (client) => {
    ponerDatos(
      client,
      claveDeProyectosActivos(),
      paginar(proyectos ?? activosDelComedor(), FILTROS_PROYECTOS_ACTIVOS)
    );
    const clave = claves.colaboradoras.detalle(id);
    if (cargando) return ponerCargando(client, clave);
    if (conError) return ponerError(client, clave, conError);
    ponerDatos(client, clave, persona(id));
  };
}

function Estado({ id = ID.colaboradora.ana, ...opciones }) {
  return (
    <MuestraDePantalla
      ruta={`/colaboradoras/${id}/mensaje`}
      patron="/colaboradoras/:id/mensaje"
      usuario={sesionColectivo}
      preparar={precargar(id, opciones)}
    >
      <SendMessage />
    </MuestraDePantalla>
  );
}

export default {
  titulo: 'Enviar mensaje',
  grupo: 'Pantallas',
  descripcion:
    'Pantalla de /colaboradoras/:id/mensaje (N-115) en cada estado. Al enviar responde MSW; probá dejar el mensaje vacío o pegar más de 1.000 caracteres para ver la validación.',
  variantes: [
    {
      nombre: 'Un solo proyecto activo',
      descripcion: 'El proyecto viene elegido. El perfil es opcional («Ninguno en particular»).',
      render: () => <Estado />,
    },
    {
      nombre: 'Varios proyectos activos',
      descripcion:
        'Arranca sin elegir. Al cambiar de proyecto, «Para qué perfil» se rearma y se anuncia cuántos perfiles tiene.',
      render: () => <Estado proyectos={DOS_PROYECTOS()} />,
    },
    {
      nombre: 'No recibe mensajes',
      descripcion: 'Se llega solo por URL: sin formulario, con «Volver al perfil».',
      render: () => <Estado id={ID.colaboradora.tomas} />,
    },
    {
      nombre: 'Sin proyectos activos',
      descripcion: 'Se llega solo por URL: sin formulario, con «Nuevo proyecto».',
      render: () => <Estado proyectos={[]} />,
    },
    {
      nombre: 'Cargando',
      render: () => <Estado cargando />,
    },
    {
      nombre: 'Error de red al cargar',
      render: () => <Estado conError={errorDeMuestra.red()} />,
    },
    {
      nombre: 'No existe (404)',
      descripcion: '«No encontramos a esta persona» con «Volver a Buscar personas».',
      render: () => <Estado id={ID.inexistente} conError={errorDeMuestra.noEncontrado()} />,
    },
  ],
};
