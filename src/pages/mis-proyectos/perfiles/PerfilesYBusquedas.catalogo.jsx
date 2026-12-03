import { claves } from '../../../api/claves.js';
import MuestraDePantalla from '../../../catalogo/MuestraDePantalla.jsx';
import {
  errorDeMuestra,
  ponerCargando,
  ponerDatos,
  ponerError,
} from '../../../catalogo/estadosDeConsulta.js';
import { sesionColectivo } from '../../../layout/muestras.js';
import { FRASES_POR_CODIGO } from '../../../lib/errores.js';
import { db } from '../../../mocks/estado.js';
import { ID } from '../../../mocks/fixtures/index.js';
import { habilidadDTO, proyectoDTO } from '../../../mocks/serializadores.js';
import { avisoDeServidorDePerfil, clasificarErrorDePerfil } from './avisosDePerfiles.js';
import { valoresDePerfil } from './perfiles.js';
import PerfilesYBusquedas from './PerfilesYBusquedas.jsx';

/*
 * Vista de estados de Perfiles y búsquedas (ficha bruno-perfiles-y-cupo.md, N-108). Cada variante es la pantalla real
 * dentro de <MuestraDePantalla>, con su propia URL, su caché precargada SIN RED (el proyecto y las habilidades) y la
 * sesión del Comedor Alegre, dueño del proyecto de turnos. Ese proyecto trae los tres casos de cupo: un perfil con lugar
 * libre, uno completo y uno sin límite.
 *
 * Para llegar a un formulario o a un error sin recorrer la pantalla, ésta acepta unas props de arranque (editandoInicial,
 * agregandoInicial, formularioInicial, avisoDeBusquedaInicial). Todas las muestras pasan `enfocar={false}`: no hay que
 * robarle el foco a la página. El diálogo de «Quitar el perfil» se dibuja fuera de la muestra: tiene su propia entrada
 * (ConfirmDialog).
 */

const turnos = () => proyectoDTO(db.proyectos.find((p) => p.id === ID.proyecto.turnos));
const deOtroColectivo = () =>
  proyectoDTO(db.proyectos.find((p) => p.id === ID.proyecto.mapaHuertas));
const habilidades = () => db.habilidades.map(habilidadDTO);
const perfilDe = (dto, id) => dto.perfiles.find((p) => p.id === id);

// La búsqueda es de cada perfil: cambia la de uno solo y deja la de los demás
const conBusquedaDe = (dto, perfilId, cambios) => ({
  ...dto,
  perfiles: dto.perfiles.map((p) => (p.id === perfilId ? { ...p, ...cambios } : p)),
});

// El perfil de interfaz con dos personas aceptadas: así un cupo de 1 es menor que los lugares ocupados
const conDosAceptadas = () => {
  const dto = turnos();
  const otra = { ...dto.colaboraciones.find((c) => c.perfilId === ID.perfil.turnosFrontend) };
  return { ...dto, colaboraciones: [...dto.colaboraciones, { ...otra, id: 'otra-aceptada' }] };
};

function Estado({ dto = turnos(), cargando = false, error = null, ...props }) {
  const clave = claves.proyectos.detalle(dto.id);
  return (
    <MuestraDePantalla
      ruta={`/mis-proyectos/${dto.id}/perfiles`}
      patron="/mis-proyectos/:id/perfiles"
      usuario={sesionColectivo}
      preparar={(client) => {
        ponerDatos(client, claves.catalogos.habilidades(), habilidades());
        if (cargando) ponerCargando(client, clave);
        else if (error) ponerError(client, clave, error);
        else ponerDatos(client, clave, dto);
      }}
    >
      <PerfilesYBusquedas enfocar={false} {...props} />
    </MuestraDePantalla>
  );
}

export default {
  titulo: 'Perfiles y búsquedas',
  grupo: 'Pantallas',
  descripcion:
    'Sección de la gestión de un proyecto (/mis-proyectos/:id/perfiles, ficha de Bruno): la búsqueda y los perfiles con su cupo, en cada estado. Lo que escribas en las muestras no se guarda.',
  variantes: [
    {
      nombre: 'Con datos',
      descripcion:
        'Tres perfiles, cada uno con su búsqueda abierta: uno con lugar libre, uno con el cupo completo y uno sin límite. «Quitar» queda deshabilitado en los que ya tienen colaboraciones.',
      render: () => <Estado />,
    },
    {
      nombre: 'Con fecha de cierre',
      descripcion:
        'La búsqueda de un perfil dice «Recibe postulaciones hasta el 31 de diciembre de 2099».',
      render: () => (
        <Estado
          dto={conBusquedaDe(turnos(), ID.perfil.turnosFrontend, {
            busquedaHasta: '2099-12-31T23:59:59-03:00',
          })}
        />
      ),
    },
    {
      nombre: 'Búsqueda vencida',
      descripcion:
        'La búsqueda de un perfil sigue abierta pero la fecha de cierre pasó: se muestra cerrada y pide una fecha nueva para abrirla.',
      render: () => (
        <Estado
          dto={conBusquedaDe(turnos(), ID.perfil.turnosFrontend, {
            busquedaHasta: '2026-11-10T23:59:59-03:00',
            aceptaPostulaciones: false,
          })}
        />
      ),
    },
    {
      nombre: 'Búsqueda cerrada',
      descripcion:
        'Un perfil con la búsqueda cerrada a mano mientras los otros siguen buscando: las postulaciones pendientes siguen esperando respuesta.',
      render: () => (
        <Estado
          dto={conBusquedaDe(turnos(), ID.perfil.turnosDiseno, {
            busquedaAbierta: false,
            aceptaPostulaciones: false,
          })}
        />
      ),
    },
    {
      nombre: 'Editando el cupo de un perfil',
      descripcion:
        '«Editar el perfil …» abre el formulario en el lugar, con «Cupo» primero y el foco ahí. Sin cambios, «Guardar cambios» queda deshabilitado.',
      render: () => <Estado editandoInicial={ID.perfil.turnosDiseno} />,
    },
    {
      nombre: 'Editando con un cupo menor que los aceptados',
      descripcion:
        'El perfil tiene 2 personas aceptadas y el cupo dice 1: se avisa antes de enviar, junto al campo.',
      render: () => {
        const dto = conDosAceptadas();
        return (
          <Estado
            dto={dto}
            editandoInicial={ID.perfil.turnosFrontend}
            formularioInicial={{
              valoresIniciales: {
                ...valoresDePerfil(perfilDe(dto, ID.perfil.turnosFrontend)),
                cupo: '1',
              },
              validarAlMontar: true,
            }}
          />
        );
      },
    },
    {
      nombre: 'Agregando un perfil',
      descripcion:
        '«Agregar un perfil» abre el formulario al final de la lista, con el foco en «Nombre del perfil».',
      render: () => <Estado agregandoInicial />,
    },
    {
      nombre: 'Agregando con errores',
      descripcion: 'Un perfil vacío: una frase junto a cada campo.',
      render: () => <Estado agregandoInicial formularioInicial={{ validarAlMontar: true }} />,
    },
    {
      nombre: 'Error al guardar el perfil',
      descripcion: 'No se pudo guardar: lo escrito sigue y «Reintentar» vuelve a mandar lo mismo.',
      render: () => (
        <Estado
          editandoInicial={ID.perfil.turnosDiseno}
          formularioInicial={{
            avisoInicial: avisoDeServidorDePerfil(errorDeMuestra.delServidor().frase),
          }}
        />
      ),
    },
    {
      nombre: 'Cupo menor que los aceptados (409)',
      descripcion:
        'El backend lo rechaza: su frase y cómo bajarlo (desasociar a alguien en Equipo y contactos).',
      render: () => (
        <Estado
          editandoInicial={ID.perfil.turnosFrontend}
          formularioInicial={{
            avisoInicial: clasificarErrorDePerfil(
              errorDeMuestra.conCodigo('CUPO_MENOR_QUE_ACEPTADAS')
            ).aviso,
          }}
        />
      ),
    },
    {
      nombre: 'Error al cerrar la búsqueda',
      descripcion:
        'El aviso va dentro del bloque de la búsqueda del perfil, con las mismas frases que los perfiles.',
      render: () => (
        <Estado
          avisoDeBusquedaInicial={{
            perfilId: ID.perfil.turnosFrontend,
            aviso: avisoDeServidorDePerfil(FRASES_POR_CODIGO.ERROR_INTERNO),
          }}
        />
      ),
    },
    {
      nombre: 'Proyecto finalizado',
      descripcion: 'Solo lectura: se ven los perfiles y la búsqueda, sin botones de cambio.',
      render: () => (
        <Estado dto={{ ...turnos(), estado: 'FINALIZADO', aceptaPostulaciones: false }} />
      ),
    },
    {
      nombre: 'Cargando',
      descripcion: 'La respuesta no llega: esqueleto después de 300 ms, con el título a la vista.',
      render: () => <Estado cargando />,
    },
    {
      nombre: 'No existe (404)',
      descripcion: 'La página de no existe, con un camino de vuelta a Mis proyectos.',
      render: () => <Estado error={errorDeMuestra.noEncontrado()} />,
    },
    {
      nombre: 'Proyecto de otro colectivo',
      descripcion:
        '`GET /proyectos/:id` es público y no da 403: se compara el colectivo del proyecto con el de la sesión.',
      render: () => <Estado dto={deOtroColectivo()} />,
    },
  ],
};
