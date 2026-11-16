import { claves } from '../../../api/claves.js';
import MuestraDePantalla from '../../../catalogo/MuestraDePantalla.jsx';
import {
  errorDeMuestra,
  ponerCargando,
  ponerDatos,
  ponerError,
} from '../../../catalogo/estadosDeConsulta.js';
import { sesionColaboradora } from '../../../layout/muestras.js';
import { db } from '../../../mocks/estado.js';
import { colaboracionDTO } from '../../../mocks/serializadores.js';
import MyCollaborations from './MyCollaborations.jsx';

/*
 * Vista de estados de Mis colaboraciones (ficha tomas-equipo-y-bajas.md, N-108): la pantalla real dentro de
 * <MuestraDePantalla>, con la caché precargada SIN RED (las colaboraciones de Ana, de los fixtures) y su sesión.
 * Darse de baja en una muestra va a MSW.
 */

const clave = () => claves.postulaciones.todasDeColaboradora(sesionColaboradora.colaboradoraId);
const deAna = () =>
  db.colaboraciones
    .filter((c) => c.colaboradoraId === sesionColaboradora.colaboradoraId)
    .map(colaboracionDTO);

function Estado({ preparar }) {
  return (
    <MuestraDePantalla
      ruta="/mi-actividad/colaboraciones"
      patron="/mi-actividad/colaboraciones"
      usuario={sesionColaboradora}
      preparar={preparar}
    >
      <MyCollaborations enfocar={false} />
    </MuestraDePantalla>
  );
}

export default {
  titulo: 'Mis colaboraciones',
  grupo: 'Pantallas',
  descripcion:
    'Los proyectos de los que la persona es o fue parte, y la baja con confirmación (/mi-actividad/colaboraciones, ficha de Tomás).',
  variantes: [
    {
      nombre: 'Con datos',
      descripcion:
        'Un proyecto en curso con «Dar de baja mi colaboración» y, en «Terminadas», uno que terminó con el proyecto.',
      render: () => <Estado preparar={(client) => ponerDatos(client, clave(), deAna())} />,
    },
    {
      nombre: 'Vacío',
      descripcion: 'Todavía en ningún equipo: el camino a Explorar proyectos.',
      render: () => <Estado preparar={(client) => ponerDatos(client, clave(), [])} />,
    },
    {
      nombre: 'Cargando',
      descripcion: 'La lista no llega: esqueleto después de 300 ms, con el título a la vista.',
      render: () => <Estado preparar={(client) => ponerCargando(client, clave())} />,
    },
    {
      nombre: 'Error de red',
      descripcion: '«No pudimos cargar tus colaboraciones», la frase de la red y «Reintentar».',
      render: () => (
        <Estado preparar={(client) => ponerError(client, clave(), errorDeMuestra.red())} />
      ),
    },
  ],
};
