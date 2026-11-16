import { claves } from '../../../api/claves.js';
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
import { proyectoDTO } from '../../../mocks/serializadores.js';
import { clasificarErrorDeLogro } from './avisosDeLogros.js';
import AvanceYLogros from './AvanceYLogros.jsx';

/*
 * Vista de estados de Avance y logros (ficha bruno-logros.md). Cada variante es la pantalla real dentro de
 * <MuestraDePantalla>, con su URL, su caché precargada SIN RED y la sesión del Comedor Alegre, dueño del proyecto de
 * turnos (dos logros: 20 % y 45 %). Para llegar a un formulario o a un error sin recorrer la pantalla, ésta acepta props de
 * arranque (editandoInicial, formularioInicial, avisoInicial). Todas pasan `enfocar={false}`.
 */

const turnos = () => proyectoDTO(db.proyectos.find((p) => p.id === ID.proyecto.turnos));
const sinLogros = () => ({ ...turnos(), logros: [], porcentajeActual: 0 });
const finalizado = () => ({ ...turnos(), estado: 'FINALIZADO', aceptaPostulaciones: false });
const deOtroColectivo = () =>
  proyectoDTO(db.proyectos.find((p) => p.id === ID.proyecto.mapaHuertas));

function Estado({ dto = turnos(), cargando = false, error = null, ...props }) {
  const clave = claves.proyectos.detalle(dto.id);
  return (
    <MuestraDePantalla
      ruta={`/mis-proyectos/${dto.id}/avance`}
      patron="/mis-proyectos/:id/avance"
      usuario={sesionColectivo}
      preparar={(client) => {
        if (cargando) ponerCargando(client, clave);
        else if (error) ponerError(client, clave, error);
        else ponerDatos(client, clave, dto);
      }}
    >
      <AvanceYLogros enfocar={false} {...props} />
    </MuestraDePantalla>
  );
}

export default {
  titulo: 'Avance y logros',
  grupo: 'Pantallas',
  descripcion:
    'Sección de la gestión de un proyecto (/mis-proyectos/:id/avance, ficha de Bruno): el avance, la línea de hitos y el formulario para cargar logros, en cada estado. Lo que escribas en las muestras no se guarda.',
  variantes: [
    {
      nombre: 'Con logros',
      descripcion:
        'El avance sale del último logro cargado. Cada logro tiene «Corregir» y «Borrar», y arriba el formulario «Cargar un logro».',
      render: () => <Estado />,
    },
    {
      nombre: 'Sin logros',
      descripcion:
        '«Todavía no cargaste logros»: el formulario para cargar el primero sigue a la vista.',
      render: () => <Estado dto={sinLogros()} />,
    },
    {
      nombre: 'Corrigiendo un logro',
      descripcion:
        '«Corregir el logro …» abre el formulario en el lugar, con el foco en «Qué se logró». Sin cambios, «Guardar cambios» queda deshabilitado.',
      render: () => <Estado editandoInicial={ID.logro.turnosAltas} />,
    },
    {
      nombre: 'Corrigiendo con errores',
      descripcion: 'Un logro sin descripción ni porcentaje: una frase junto a cada campo.',
      render: () => (
        <Estado
          editandoInicial={ID.logro.turnosAltas}
          formularioInicial={{
            valoresIniciales: { descripcion: '', porcentaje: '', fecha: '' },
            validarAlMontar: true,
          }}
        />
      ),
    },
    {
      nombre: 'Porcentaje menor que el avance',
      descripcion:
        'Es el último logro y el porcentaje baja del avance actual: se avisa junto al campo, sin bloquear.',
      render: () => (
        <Estado
          editandoInicial={ID.logro.turnosAltas}
          formularioInicial={{
            valoresIniciales: {
              descripcion: 'Alta de familias y padrón en funcionamiento',
              porcentaje: '30',
              fecha: '',
            },
          }}
        />
      ),
    },
    {
      nombre: 'Error al guardar el logro',
      descripcion: 'No se pudo guardar: lo escrito sigue y «Reintentar» vuelve a mandar lo mismo.',
      render: () => (
        <Estado
          editandoInicial={ID.logro.turnosAltas}
          formularioInicial={{
            avisoInicial: clasificarErrorDeLogro(errorDeMuestra.delServidor()).aviso,
          }}
        />
      ),
    },
    {
      nombre: 'El proyecto cambió (409)',
      descripcion: 'Otro pedido cambió el proyecto: su frase y «Volver a cargar».',
      render: () => (
        <Estado
          avisoInicial={
            clasificarErrorDeLogro(errorDeMuestra.conCodigo('PROYECTO_MODIFICADO')).aviso
          }
        />
      ),
    },
    {
      nombre: 'Proyecto finalizado',
      descripcion:
        'Solo lectura: se ven el avance y los logros, sin formulario ni botones, y un aviso con el enlace a la página pública.',
      render: () => <Estado dto={finalizado()} />,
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
