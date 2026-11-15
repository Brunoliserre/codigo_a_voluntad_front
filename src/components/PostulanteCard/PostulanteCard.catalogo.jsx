import { useState } from 'react';
import { ID } from '../../mocks/fixtures/index.js';
import { db } from '../../mocks/estado.js';
import { colaboracionParaElColectivoDTO, contactoDTO } from '../../mocks/serializadores.js';
import PostulanteCard from './PostulanteCard.jsx';
import styles from './PostulanteCard.catalogo.module.css';

// Postulaciones tal como las ve el colectivo dueño (GET /api/proyectos/:id/postulaciones), armadas con el mismo
// serializador que usan los handlers de MSW.
const postulacion = (id) =>
  colaboracionParaElColectivoDTO(db.colaboraciones.find((c) => c.id === id));
const contactoDe = (colaboradoraId) =>
  contactoDTO(db.colaboradoras.find((c) => c.id === colaboradoraId));

const K = ID.colaboracion;
const pendienteConNombre = postulacion(K.valentinaTurnosFrontend);
const pendienteAnonima = postulacion(K.camilaTurnosFrontend);
const aceptada = postulacion(K.anaTurnosFrontend);
const aceptadaAnonima = postulacion(K.luciaTurnosBackend);
const rechazada = postulacion(K.tomasTurnosDiseno);

const largo = {
  ...pendienteConNombre,
  colaboradora: {
    ...pendienteConNombre.colaboradora,
    nombreVisible: 'María de los Ángeles Fernández Echeverría Santisteban',
  },
  perfil: {
    ...pendienteConNombre.perfil,
    descripcion:
      'Desarrollo de la interfaz de reserva accesible con React, pruebas automatizadas y documentación',
  },
  postulante: {
    ...pendienteConNombre.postulante,
    presentacion:
      'Trabajo hace seis años en interfaces web accesibles. Coordiné la migración del sistema de turnos de un centro de salud barrial y puedo dedicar unas cinco horas por semana, sobre todo los fines de semana.',
  },
};

// En la app, «Aceptar» llama a la API directo, sin diálogo, y avisa con un toast; solo «Rechazar» se confirma con
// ConfirmDialog (decisiones 12 y 35). Acá solo se cuenta qué pidió la tarjeta.
function ConAcciones(props) {
  const [ultima, setUltima] = useState('');
  return (
    <div className={styles.columna}>
      <PostulanteCard
        {...props}
        onAceptar={() =>
          setUltima(
            'La tarjeta pidió aceptar. En la app, «Aceptar» llama a la API directo, sin diálogo, y avisa con un toast.'
          )
        }
        onRechazar={() =>
          setUltima(
            'La tarjeta pidió rechazar. En la app, la pantalla pide confirmar con ConfirmDialog antes de llamar a la API.'
          )
        }
      />
      <p role="status" className={styles.nota}>
        {ultima}
      </p>
    </div>
  );
}

export default {
  titulo: 'PostulanteCard',
  grupo: 'Componentes',
  descripcion:
    'Postulación vista por el colectivo dueño: nombre con enlace al perfil público o «Postulación anónima N» (D5, D6), estado en palabras y contacto solo al aceptar. Las acciones llaman a callbacks: en la app «Aceptar» llama a la API directo, sin diálogo, y avisa con un toast; solo «Rechazar» se confirma con ConfirmDialog.',
  variantes: [
    {
      nombre: 'Pendiente con nombre',
      render: () => <ConAcciones postulacion={pendienteConNombre} />,
    },
    {
      nombre: 'Pendiente anónima',
      descripcion: 'Sin nombre ni enlace. El número lo calcula la pantalla por orden de llegada.',
      render: () => <ConAcciones postulacion={pendienteAnonima} numeroAnonima={1} />,
    },
    {
      nombre: 'Pendiente con el cupo completo',
      descripcion:
        '«Aceptar» queda con aria-disabled y una nota que explica por qué (decisión 20): sigue alcanzable con Tab.',
      render: () => (
        <ConAcciones
          postulacion={pendienteConNombre}
          motivoSinAceptar="El perfil tiene el cupo completo (2 de 2). Para aceptar a alguien más, ampliá el cupo en Perfiles y búsquedas."
        />
      ),
    },
    {
      nombre: 'Aceptando',
      descripcion: 'Mientras la API responde, el botón queda ocupado y dice qué pasa.',
      render: () => <ConAcciones postulacion={pendienteConNombre} accionEnCurso="aceptar" />,
    },
    {
      nombre: 'Aceptada con contacto',
      render: () => (
        <div className={styles.columna}>
          <PostulanteCard postulacion={aceptada} contacto={contactoDe(ID.colaboradora.ana)} />
        </div>
      ),
    },
    {
      nombre: 'Aceptada anónima vista por el dueño',
      descripcion:
        'D7: después de aceptar, el colectivo dueño ve nombre y contacto; en la página pública sigue como «Persona anónima».',
      render: () => (
        <div className={styles.columna}>
          <PostulanteCard
            postulacion={aceptadaAnonima}
            contacto={contactoDe(ID.colaboradora.lucia)}
          />
        </div>
      ),
    },
    {
      nombre: 'Rechazada',
      render: () => (
        <div className={styles.columna}>
          <PostulanteCard postulacion={rechazada} />
        </div>
      ),
    },
    {
      nombre: 'Textos largos',
      descripcion: 'Nombre, perfil y presentación largos: a 320 px se parten en líneas.',
      render: () => <ConAcciones postulacion={largo} />,
    },
  ],
};
