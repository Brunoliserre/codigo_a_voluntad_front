import { claves } from '../../../api/claves.js';
import MuestraDePantalla from '../../../catalogo/MuestraDePantalla.jsx';
import { errorDeMuestra, ponerDatos, ponerError } from '../../../catalogo/estadosDeConsulta.js';
import { sesionColectivo } from '../../../layout/muestras.js';
import { db } from '../../../mocks/estado.js';
import { habilidadDTO } from '../../../mocks/serializadores.js';
import { avisoDeCorte, avisoDeHabilidadInexistente, avisoDeServidor } from './avisosDelAlta.jsx';
import { PASOS, perfilVacio, valoresVacios } from './esquemaDeAlta.js';
import NewProject from './NewProject.jsx';

/*
 * Vista de estados del alta de un proyecto (ficha bruno-mis-proyectos.md, N-108). Cada variante es la pantalla real dentro
 * de <MuestraDePantalla>, con su propia URL, su caché precargada SIN RED (las habilidades) y la sesión del Comedor Alegre.
 *
 * Para llegar a un paso, a sus errores o a un aviso sin recorrer el formulario, la pantalla acepta unas props de
 * arranque (pasoInicial, valoresIniciales, validarAlMontar, avisoInicial, borradorInicial). Todas las muestras pasan
 * `conBorrador={false}` (comparten sessionStorage y una pisaría el borrador de las otras) y `enfocar={false}` (no hay que
 * robarle el foco a la página).
 */

const RUTA = '/mis-proyectos/nuevo';
const habilidades = () => db.habilidades.map(habilidadDTO);
const idDe = (titulo) => db.habilidades.find((h) => h.titulo === titulo).id;

const BACKEND = idDe('Desarrollo backend con Node');
const DISENO = idDe('Diseño UX/UI');
const REACT = idDe('Desarrollo web con React');

const perfilBackend = () => ({
  ...perfilVacio(),
  nombre: 'Back-end',
  cantidad: '6',
  modalidades: ['GRATUITA'],
  habilidadesRequeridasIds: [BACKEND],
  cupo: '2',
});

const perfilDiseno = () => ({
  ...perfilVacio(),
  nombre: 'Diseño UX/UI',
  cantidad: '20',
  unidad: 'HORAS_TOTALES',
  modalidades: ['GRATUITA', 'CON_INCENTIVO'],
  habilidadesRequeridasIds: [DISENO],
  habilidadesOpcionalesIds: [REACT],
});

const datosDelProyecto = () => ({
  ...valoresVacios(),
  titulo: 'Sistema de turnos para el comedor',
  descripcion:
    'Hoy los turnos se anotan a mano en un cuaderno. Queremos un sistema simple para las familias.',
  enlaceCodigoFuente: 'https://github.com/comedor-alegre/turnos',
});

const completo = () => ({ ...datosDelProyecto(), perfiles: [perfilBackend(), perfilDiseno()] });

function Estado({ habilidadesConError = false, ...props }) {
  return (
    <MuestraDePantalla
      ruta={RUTA}
      usuario={sesionColectivo}
      preparar={(client) => {
        if (habilidadesConError) {
          ponerError(client, claves.catalogos.habilidades(), errorDeMuestra.red());
        } else {
          ponerDatos(client, claves.catalogos.habilidades(), habilidades());
        }
      }}
    >
      <NewProject conBorrador={false} enfocar={false} {...props} />
    </MuestraDePantalla>
  );
}

export default {
  titulo: 'Nuevo proyecto',
  grupo: 'Pantallas',
  descripcion:
    'Alta de un proyecto (/mis-proyectos/nuevo, ficha de Bruno): tres pasos con revisión, en cada estado. Las muestras arrancan en el paso o con el aviso que cada una necesita; lo que escribas en ellas no se guarda.',
  variantes: [
    {
      nombre: 'Paso 1: datos del proyecto',
      descripcion: 'Título, descripción y los dos enlaces opcionales.',
      render: () => <Estado />,
    },
    {
      nombre: 'Paso 1 con errores',
      descripcion:
        'Con dos o más errores, el resumen «Revisá 2 campos antes de seguir.» con un enlace a cada campo, y la frase también junto a cada uno.',
      render: () => <Estado validarAlMontar />,
    },
    {
      nombre: 'Paso 2: un perfil abierto',
      descripcion:
        'Los campos del perfil: nombre, dedicación, modalidad, habilidades requeridas y opcionales, y cupo. «Quitar este perfil» queda deshabilitado con un solo perfil.',
      render: () => (
        <Estado
          pasoInicial={PASOS.PERFILES}
          valoresIniciales={{ ...datosDelProyecto(), perfiles: [perfilBackend()] }}
        />
      ),
    },
    {
      nombre: 'Paso 2: perfiles plegados',
      descripcion:
        'Cada perfil terminado queda como resumen con su botón «Editar»; «Agregar otro perfil» abre uno nuevo.',
      render: () => (
        <Estado pasoInicial={PASOS.PERFILES} abiertoInicial={null} valoresIniciales={completo()} />
      ),
    },
    {
      nombre: 'Paso 2 con errores',
      descripcion: 'Un perfil vacío: una frase junto a cada campo y el resumen de errores.',
      render: () => (
        <Estado
          pasoInicial={PASOS.PERFILES}
          valoresIniciales={datosDelProyecto()}
          validarAlMontar
        />
      ),
    },
    {
      nombre: 'Paso 2: habilidades sin cargar',
      descripcion:
        'Aviso con «Reintentar». Lo escrito sigue y el resto del perfil se puede completar.',
      render: () => (
        <Estado
          pasoInicial={PASOS.PERFILES}
          valoresIniciales={datosDelProyecto()}
          habilidadesConError
        />
      ),
    },
    {
      nombre: 'Paso 3: convocatoria y revisión',
      descripcion:
        'La casilla «Recibir postulaciones apenas se publique», la fecha de cierre opcional y el resumen con «Cambiar».',
      render: () => <Estado pasoInicial={PASOS.REVISION} valoresIniciales={completo()} />,
    },
    {
      nombre: 'Paso 3 con la fecha de cierre pasada',
      descripcion: 'La fecha tiene que ser hoy o después: una sola frase, junto al campo.',
      render: () => (
        <Estado
          pasoInicial={PASOS.REVISION}
          valoresIniciales={{ ...completo(), busquedaHasta: '2020-01-01' }}
          validarAlMontar
        />
      ),
    },
    {
      nombre: 'Borrador pendiente',
      descripcion:
        'Si la persona salió a mitad de camino, al volver se le ofrece seguir donde dejó.',
      render: () => <Estado borradorInicial={datosDelProyecto()} />,
    },
    {
      nombre: 'Error del servidor al publicar',
      descripcion:
        'No se pudo publicar; lo escrito sigue y «Publicar proyecto» vuelve a intentarlo.',
      render: () => (
        <Estado
          pasoInicial={PASOS.REVISION}
          valoresIniciales={completo()}
          avisoInicial={avisoDeServidor(errorDeMuestra.delServidor().frase)}
        />
      ),
    },
    {
      nombre: 'Corte al enviar',
      descripcion:
        'Sin respuesta: no se afirma que se guardó y se manda a Mis proyectos a comprobarlo antes de volver a intentar.',
      render: () => (
        <Estado
          pasoInicial={PASOS.REVISION}
          valoresIniciales={completo()}
          avisoInicial={avisoDeCorte()}
        />
      ),
    },
    {
      nombre: 'Una habilidad ya no existe',
      descripcion:
        'El backend rechaza una habilidad elegida: se vuelve al paso 2 para elegirlas de nuevo.',
      render: () => (
        <Estado
          pasoInicial={PASOS.PERFILES}
          valoresIniciales={completo()}
          avisoInicial={avisoDeHabilidadInexistente()}
        />
      ),
    },
  ],
};
