import { claves } from '../../../api/claves.js';
import MuestraDePantalla from '../../../catalogo/MuestraDePantalla.jsx';
import {
  errorDeMuestra,
  ponerCargando,
  ponerDatos,
  ponerError,
} from '../../../catalogo/estadosDeConsulta.js';
import { sesionColectivo } from '../../../layout/muestras.js';
import { EstadoColaboracion as E } from '../../../lib/enums.js';
import {
  finalizado,
  ID_PROYECTO,
  postulacionesDeMuestra,
  prepararProyecto,
  proyectoDeMuestra,
} from '../postulaciones/muestras.js';
import ProjectTeam from './ProjectTeam.jsx';

/*
 * Vista de estados de Equipo y contactos (ficha tomas-equipo-y-bajas.md, N-108). Usa los mismos datos de muestra que
 * Postulaciones recibidas (las dos pantallas leen la misma lista), con la caché precargada SIN RED y la sesión del
 * Comedor Alegre. Desasociar en una muestra va a MSW.
 */

const RUTA = `/mis-proyectos/${ID_PROYECTO}/equipo`;

function Estado({ preparar }) {
  return (
    <MuestraDePantalla
      ruta={RUTA}
      patron="/mis-proyectos/:id/equipo"
      usuario={sesionColectivo}
      preparar={preparar}
    >
      <ProjectTeam enfocar={false} />
    </MuestraDePantalla>
  );
}

const listaCon = (preparar) => (client) => {
  ponerDatos(client, claves.proyectos.detalle(ID_PROYECTO), proyectoDeMuestra());
  preparar(client, claves.postulaciones.delProyecto(ID_PROYECTO));
};

export default {
  titulo: 'Equipo y contactos',
  grupo: 'Pantallas',
  descripcion:
    'Quién ocupa cada perfil, con su contacto, y la baja con confirmación (/mis-proyectos/:id/equipo, ficha de Tomás).',
  variantes: [
    {
      nombre: 'Con datos',
      descripcion:
        'Dos personas en el equipo con su contacto y «Desasociar»; debajo, «Participaron» plegado.',
      render: () => <Estado preparar={(client) => prepararProyecto(client)} />,
    },
    {
      nombre: 'Sin acceso a un contacto',
      descripcion:
        'El contacto da 403: falla solo ese bloque, con «Volver a cargar el equipo»; el resto se sigue viendo.',
      render: () => (
        <Estado
          preparar={(client) =>
            prepararProyecto(client, { errorDeContacto: errorDeMuestra.sinPermiso() })
          }
        />
      ),
    },
    {
      nombre: 'Equipo vacío',
      descripcion:
        'Nadie aceptado todavía: los perfiles con su cupo, el camino a Postulaciones y «Participaron».',
      render: () => (
        <Estado
          preparar={(client) =>
            prepararProyecto(client, {
              postulaciones: postulacionesDeMuestra().filter((p) => p.estado !== E.ACEPTADA),
            })
          }
        />
      ),
    },
    {
      nombre: 'Proyecto finalizado',
      descripcion:
        'El aviso arriba, sin equipo vacío y con «Participaron» a la vista: todos terminaron con el proyecto.',
      render: () => <Estado preparar={(client) => prepararProyecto(client, finalizado())} />,
    },
    {
      nombre: 'Cargando',
      descripcion: 'La lista no llega: esqueleto después de 300 ms, con el título a la vista.',
      render: () => <Estado preparar={listaCon(ponerCargando)} />,
    },
    {
      nombre: 'Error de red',
      descripcion: '«No pudimos cargar el equipo», la frase de la red y «Reintentar».',
      render: () => (
        <Estado
          preparar={listaCon((client, clave) => ponerError(client, clave, errorDeMuestra.red()))}
        />
      ),
    },
  ],
};
