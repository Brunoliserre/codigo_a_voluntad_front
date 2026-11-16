import { claves } from '../../../api/claves.js';
import MuestraDePantalla from '../../../catalogo/MuestraDePantalla.jsx';
import {
  errorDeMuestra,
  ponerCargando,
  ponerDatos,
  ponerError,
} from '../../../catalogo/estadosDeConsulta.js';
import { sesionColectivo } from '../../../layout/muestras.js';
import { finalizado, ID_PROYECTO, prepararProyecto, proyectoDeMuestra } from './muestras.js';
import ReceivedApplications from './ReceivedApplications.jsx';

/*
 * Vista de estados de Postulaciones recibidas (ficha tomas-postulaciones-recibidas.md, N-108). Cada variante es la
 * pantalla real dentro de <MuestraDePantalla>, con la caché precargada SIN RED (muestras.js) y la sesión del Comedor
 * Alegre. Aceptar y rechazar en una muestra van a MSW.
 */

const RUTA = `/mis-proyectos/${ID_PROYECTO}/postulaciones`;

function Estado({ preparar }) {
  return (
    <MuestraDePantalla
      ruta={RUTA}
      patron="/mis-proyectos/:id/postulaciones"
      usuario={sesionColectivo}
      preparar={preparar}
    >
      <ReceivedApplications enfocar={false} />
    </MuestraDePantalla>
  );
}

const listaCon = (preparar) => (client) => {
  ponerDatos(client, claves.proyectos.detalle(ID_PROYECTO), proyectoDeMuestra());
  preparar(client, claves.postulaciones.delProyecto(ID_PROYECTO));
};

export default {
  titulo: 'Postulaciones recibidas',
  grupo: 'Pantallas',
  descripcion:
    'Las postulaciones de cada perfil del proyecto, con su cupo y pestañas por estado (/mis-proyectos/:id/postulaciones, ficha de Tomás).',
  variantes: [
    {
      nombre: 'Con datos',
      descripcion:
        'Tres perfiles: uno con dos pendientes (una con nombre y una anónima), uno con el cupo lleno y otro con rechazadas, retiradas y bajas.',
      render: () => <Estado preparar={(client) => prepararProyecto(client)} />,
    },
    {
      nombre: 'Proyecto finalizado',
      descripcion:
        'El aviso arriba y sin botones: las pendientes se cerraron con el proyecto y las aceptadas terminaron con él.',
      render: () => <Estado preparar={(client) => prepararProyecto(client, finalizado())} />,
    },
    {
      nombre: 'Sin acceso a un contacto',
      descripcion:
        'En la pestaña «En el equipo», el contacto de una aceptada da 403: falla solo ese bloque, con «Volver a cargar la lista».',
      render: () => (
        <Estado
          preparar={(client) =>
            prepararProyecto(client, { errorDeContacto: errorDeMuestra.sinPermiso() })
          }
        />
      ),
    },
    {
      nombre: 'Vacío',
      descripcion: 'Todavía nadie se postuló: el camino a Perfiles y búsquedas.',
      render: () => (
        <Estado preparar={listaCon((client, clave) => ponerDatos(client, clave, []))} />
      ),
    },
    {
      nombre: 'Cargando',
      descripcion: 'La lista no llega: esqueleto después de 300 ms, con el título a la vista.',
      render: () => <Estado preparar={listaCon(ponerCargando)} />,
    },
    {
      nombre: 'Error de red',
      descripcion: '«No pudimos cargar las postulaciones», la frase de la red y «Reintentar».',
      render: () => (
        <Estado
          preparar={listaCon((client, clave) => ponerError(client, clave, errorDeMuestra.red()))}
        />
      ),
    },
  ],
};
