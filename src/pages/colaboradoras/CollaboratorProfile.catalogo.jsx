import { claves } from '../../api/claves.js';
import { consultaDeProyectos } from '../../api/proyectos.js';
import MuestraDePantalla from '../../catalogo/MuestraDePantalla.jsx';
import {
  errorDeMuestra,
  ponerCargando,
  ponerDatos,
  ponerError,
} from '../../catalogo/estadosDeConsulta.js';
import { sesionColectivo } from '../../layout/muestras.js';
import { db } from '../../mocks/estado.js';
import { ID } from '../../mocks/fixtures/index.js';
import { paginar } from '../../mocks/respuestas.js';
import { colaboradoraDTO, proyectoDTO } from '../../mocks/serializadores.js';
import CollaboratorProfile from './CollaboratorProfile.jsx';
import { FILTROS_PROYECTOS_ACTIVOS } from './filtrosDeBuscarPersonas.js';

/*
 * Vista de estados del perfil público (ficha bruno-buscar-colaboradoras.md, N-108). Cada variante es la pantalla real
 * dentro de <MuestraDePantalla> con el patrón /colaboradoras/:id, la sesión del Comedor Alegre y su caché precargada
 * SIN RED. Los datos salen de los fixtures pasados por los serializadores de MSW.
 */

const COLECTIVO_ID = sesionColectivo.colectivoId;
const persona = (id) => colaboradoraDTO(db.colaboradoras.find((c) => c.id === id));
const claveDeProyectosActivos = () =>
  claves.proyectos.deColectivo(COLECTIVO_ID, consultaDeProyectos(FILTROS_PROYECTOS_ACTIVOS));
const proyectosActivos = () =>
  db.proyectos
    .filter((p) => p.colectivoId === COLECTIVO_ID && p.estado === 'ACTIVO')
    .map(proyectoDTO);

/**
 * La función `preparar` de una variante. Opciones:
 * - `datos`: la persona de la respuesta (por defecto, la del id de los fixtures).
 * - `cargando` o `conError`: en lugar de la persona.
 * - `sinProyectoActivo`: el colectivo no tiene proyectos activos.
 */
function precargar(id, { datos, cargando, conError, sinProyectoActivo }) {
  return (client) => {
    ponerDatos(
      client,
      claveDeProyectosActivos(),
      paginar(sinProyectoActivo ? [] : proyectosActivos(), FILTROS_PROYECTOS_ACTIVOS)
    );
    const clave = claves.colaboradoras.detalle(id);
    if (cargando) return ponerCargando(client, clave);
    if (conError) return ponerError(client, clave, conError);
    ponerDatos(client, clave, datos ?? persona(id));
  };
}

function Estado({ id = ID.colaboradora.ana, ...opciones }) {
  return (
    <MuestraDePantalla
      ruta={`/colaboradoras/${id}`}
      patron="/colaboradoras/:id"
      usuario={sesionColectivo}
      preparar={precargar(id, opciones)}
    >
      <CollaboratorProfile />
    </MuestraDePantalla>
  );
}

const ana = persona(ID.colaboradora.ana);

export default {
  titulo: 'Perfil público',
  grupo: 'Pantallas',
  descripcion:
    'Pantalla de /colaboradoras/:id (N-115) en cada estado: quién es, qué sabe hacer, dónde participó y «Escribirle a ‹nombre›».',
  variantes: [
    {
      nombre: 'Con datos',
      descripcion:
        'Ana: una participación actual y una pasada (decisión 46, actuales primero) y su cuenta de GitHub.',
      render: () => <Estado />,
    },
    {
      nombre: 'Cuentas guardadas como dirección',
      descripcion:
        'Perfiles viejos o de la seed: si la cuenta es una dirección entera, se toma solo el usuario para el enlace (decisión 30).',
      render: () => (
        <Estado
          datos={{
            ...ana,
            cuentaGithub: 'https://github.com/anadev?tab=repositories',
            cuentaGitlab: 'gitlab.com/anadev/',
          }}
        />
      ),
    },
    {
      nombre: 'No recibe mensajes',
      descripcion: '«Escribirle a ‹nombre›» con aria-disabled y la nota del motivo.',
      render: () => <Estado id={ID.colaboradora.tomas} />,
    },
    {
      nombre: 'Sin proyecto activo',
      descripcion: 'El botón queda inactivo y la nota ofrece «Nuevo proyecto».',
      render: () => <Estado sinProyectoActivo />,
    },
    {
      nombre: 'Vacío',
      descripcion: 'Sin presentación, habilidades, cuentas ni participaciones.',
      render: () => (
        <Estado
          datos={{
            ...ana,
            presentacion: null,
            habilidades: [],
            colaboraciones: [],
            cuentaGithub: null,
            cuentaGitlab: null,
          }}
        />
      ),
    },
    {
      nombre: 'Cargando',
      render: () => <Estado cargando />,
    },
    {
      nombre: 'Error de red',
      descripcion: '«No pudimos cargar este perfil» con la frase de la red y «Reintentar».',
      render: () => <Estado conError={errorDeMuestra.red()} />,
    },
    {
      nombre: 'No existe (404)',
      descripcion: '«No encontramos a esta persona» con «Volver a Buscar personas».',
      render: () => <Estado id={ID.inexistente} conError={errorDeMuestra.noEncontrado()} />,
    },
  ],
};
