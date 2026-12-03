import { useId } from 'react';
import { ID } from '../../mocks/fixtures/index.js';
import { db } from '../../mocks/estado.js';
import { colaboradoraDTO, habilidadDTO } from '../../mocks/serializadores.js';
import PersonaCard from './PersonaCard.jsx';
import styles from './PersonaCard.catalogo.module.css';

// Personas tal como llegan de GET /api/colaboradoras, armadas con el mismo serializador que usan los handlers de MSW.
const persona = (id) => colaboradoraDTO(db.colaboradoras.find((c) => c.id === id));

// Ana con 5 habilidades: la tarjeta muestra 3 y «… y 2 más»
const conMuchasHabilidades = {
  ...persona(ID.colaboradora.ana),
  habilidades: db.habilidades.slice(0, 5).map(habilidadDTO),
};
const noRecibeMensajes = persona(ID.colaboradora.tomas);
const conPronombreElle = persona(ID.colaboradora.valentina);
const vacia = { ...persona(ID.colaboradora.lucia), habilidades: [], presentacion: null };
const larga = {
  ...persona(ID.colaboradora.lucia),
  nombreVisible: 'María de los Ángeles Fernández Echeverría Santisteban',
  presentacion:
    'Trabajo hace seis años en sistemas para organizaciones sociales: coordiné la migración del sistema de turnos de un centro de salud barrial, armé la base de datos de una red de comedores y puedo dedicar unas cinco horas por semana, sobre todo los fines de semana.',
};

// El Banner único de Buscar personas, para que «Enviar mensaje» tenga a qué apuntar con aria-describedby.
function SinProyectoActivo() {
  const id = useId();
  return (
    <div className={styles.columna}>
      <p id={id} className={styles.nota}>
        (Banner de la pantalla) Para escribirle necesitás un proyecto activo: el mensaje sale desde
        uno de tus proyectos.
      </p>
      <PersonaCard persona={conMuchasHabilidades} idMotivoSinMensaje={id} />
    </div>
  );
}

const enColumna = (props) => (
  <div className={styles.columna}>
    <PersonaCard {...props} />
  </div>
);

export default {
  titulo: 'PersonaCard',
  grupo: 'Componentes',
  descripcion:
    'Persona registrada para colaborar, en Buscar personas (decisión 45): nombre con pronombres, hasta 3 habilidades, la presentación en 2 renglones y «Ver perfil» y «Enviar mensaje», con el nombre en texto oculto. Sin acciones es la del aside de Enviar mensaje (decisión 47).',
  variantes: [
    {
      nombre: 'Con más de 3 habilidades',
      descripcion: 'Muestra 3 y cierra con «… y N más».',
      render: () => enColumna({ persona: conMuchasHabilidades }),
    },
    {
      nombre: 'Con pronombre elle',
      render: () => enColumna({ persona: conPronombreElle }),
    },
    {
      nombre: 'No recibe mensajes',
      descripcion:
        '«Enviar mensaje» con aria-disabled y la nota del motivo en la tarjeta (sigue en el orden de Tab).',
      render: () => enColumna({ persona: noRecibeMensajes }),
    },
    {
      nombre: 'Sin proyecto activo',
      descripcion:
        'El motivo es el Banner único de la pantalla: la tarjeta lo enlaza con aria-describedby y no lo repite.',
      render: () => <SinProyectoActivo />,
    },
    {
      nombre: 'Sin habilidades ni presentación',
      render: () => enColumna({ persona: vacia }),
    },
    {
      nombre: 'Nombre y presentación largos',
      descripcion: 'La presentación se corta a 2 renglones; el nombre largo no desborda.',
      render: () => enColumna({ persona: larga }),
    },
    {
      nombre: 'Sin acciones',
      descripcion: 'Para el aside de Enviar mensaje (decisión 47).',
      render: () => enColumna({ persona: conMuchasHabilidades, acciones: false }),
    },
  ],
};
