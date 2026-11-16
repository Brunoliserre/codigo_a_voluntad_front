import { claves } from '../../../api/claves.js';
import MuestraDePantalla from '../../../catalogo/MuestraDePantalla.jsx';
import {
  errorDeMuestra,
  ponerCargando,
  ponerDatos,
  ponerError,
} from '../../../catalogo/estadosDeConsulta.js';
import { sesionColectivo } from '../../../layout/muestras.js';
import { FRASES, FRASES_POR_CODIGO } from '../../../lib/errores.js';
import { db } from '../../../mocks/estado.js';
import { ID } from '../../../mocks/fixtures/index.js';
import { proyectoDTO } from '../../../mocks/serializadores.js';
import { avisoDeConflicto, avisoDeCorte, avisoDeServidor } from './avisosDeEdicion.js';
import { valoresDeProyecto } from './cuerpoDeEdicion.js';
import EditProject from './EditProject.jsx';

/*
 * Vista de estados de la edición de un proyecto (ficha bruno-mis-proyectos.md, N-108). Cada variante es la pantalla real
 * dentro de <MuestraDePantalla>, con su propia URL, su caché precargada SIN RED (el detalle del proyecto) y la sesión del
 * Comedor Alegre, dueño del proyecto de turnos.
 *
 * Para mostrar los errores al guardar sin provocarlos, la pantalla acepta unas props de arranque (valoresIniciales,
 * validarAlMontar, avisoInicial). Todas las muestras pasan `enfocar={false}`: no hay que robarle el foco a la página.
 */

const turnos = () => proyectoDTO(db.proyectos.find((p) => p.id === ID.proyecto.turnos));
const deOtroColectivo = () =>
  proyectoDTO(db.proyectos.find((p) => p.id === ID.proyecto.mapaHuertas));

function Estado({ dto = turnos(), cargando = false, error = null, ...props }) {
  const clave = claves.proyectos.detalle(dto.id);
  return (
    <MuestraDePantalla
      ruta={`/mis-proyectos/${dto.id}/editar`}
      patron="/mis-proyectos/:id/editar"
      usuario={sesionColectivo}
      preparar={(client) => {
        if (cargando) ponerCargando(client, clave);
        else if (error) ponerError(client, clave, error);
        else ponerDatos(client, clave, dto);
      }}
    >
      <EditProject enfocar={false} {...props} />
    </MuestraDePantalla>
  );
}

export default {
  titulo: 'Editar proyecto',
  grupo: 'Pantallas',
  descripcion:
    'Edición de un proyecto (/mis-proyectos/:id/editar, ficha de Bruno): una sola pantalla con los datos del paso 1 del alta. Lo que escribas en las muestras no se guarda.',
  variantes: [
    {
      nombre: 'Con datos',
      descripcion:
        'Los cuatro datos del proyecto, la nota hacia Perfiles y búsquedas y «Guardar cambios» deshabilitado: no hay cambios.',
      render: () => <Estado />,
    },
    {
      nombre: 'Con cambios sin guardar',
      descripcion: '«Guardar cambios» se habilita y «Cancelar» pregunta antes de descartar.',
      render: () => (
        <Estado
          valoresIniciales={{ ...valoresDeProyecto(turnos()), titulo: 'Agenda del comedor' }}
        />
      ),
    },
    {
      nombre: 'Con errores',
      descripcion:
        'Un título vacío y un enlace sin https://: el resumen «Revisá 2 campos antes de guardar.» y la frase junto a cada campo.',
      render: () => (
        <Estado
          valoresIniciales={{
            ...valoresDeProyecto(turnos()),
            titulo: '',
            enlaceSistema: 'turnos.example.org',
          }}
          validarAlMontar
        />
      ),
    },
    {
      nombre: 'Cargando',
      descripcion: 'La respuesta no llega: esqueleto después de 300 ms, con el título a la vista.',
      render: () => <Estado cargando />,
    },
    {
      nombre: 'Proyecto finalizado',
      descripcion: 'Sin formulario: el aviso y el enlace a la página pública.',
      render: () => <Estado dto={{ ...turnos(), estado: 'FINALIZADO' }} />,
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
    {
      nombre: 'Error de red al cargar',
      descripcion: 'No se pudo traer el proyecto: la frase de la red y «Reintentar».',
      render: () => <Estado error={errorDeMuestra.red()} />,
    },
    {
      nombre: 'Proyecto cambiado (409)',
      descripcion:
        'Otro pedido lo cambió mientras se editaba: la frase del error y «Volver a cargar», que descarta lo escrito.',
      render: () => (
        <Estado
          valoresIniciales={{ ...valoresDeProyecto(turnos()), titulo: 'Agenda del comedor' }}
          avisoInicial={avisoDeConflicto(FRASES_POR_CODIGO.PROYECTO_MODIFICADO)}
        />
      ),
    },
    {
      nombre: 'Proyecto finalizado al guardar (409)',
      descripcion:
        'Se finalizó mientras se editaba: ya no se puede cambiar y se vuelve a cargar para verlo.',
      render: () => (
        <Estado
          valoresIniciales={{ ...valoresDeProyecto(turnos()), titulo: 'Agenda del comedor' }}
          avisoInicial={avisoDeConflicto(FRASES_POR_CODIGO.PROYECTO_FINALIZADO)}
        />
      ),
    },
    {
      nombre: 'Corte al enviar',
      descripcion: 'Sin respuesta: no se afirma que se guardó y lo escrito sigue ahí.',
      render: () => (
        <Estado
          valoresIniciales={{ ...valoresDeProyecto(turnos()), titulo: 'Agenda del comedor' }}
          avisoInicial={avisoDeCorte()}
        />
      ),
    },
    {
      nombre: 'Error del servidor al guardar',
      descripcion: 'No se pudo guardar; lo escrito sigue y «Reintentar» vuelve a mandar lo mismo.',
      render: () => (
        <Estado
          valoresIniciales={{ ...valoresDeProyecto(turnos()), titulo: 'Agenda del comedor' }}
          avisoInicial={avisoDeServidor(FRASES.INESPERADO)}
        />
      ),
    },
  ],
};
