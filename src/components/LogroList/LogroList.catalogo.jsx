import { useState } from 'react';
import { ID } from '../../mocks/fixtures/index.js';
import { db } from '../../mocks/estado.js';
import { proyectoDTO } from '../../mocks/serializadores.js';
import Button from '../Button/Button.jsx';
import LogroList from './LogroList.jsx';
import styles from './LogroList.catalogo.module.css';

// Logros tal como vienen en el DTO del proyecto (GET /api/proyectos/:id), armados con el mismo serializador que
// usan los handlers de MSW.
const proyecto = (id) => proyectoDTO(db.proyectos.find((p) => p.id === id));

const turnos = proyecto(ID.proyecto.turnos);
const finalizado = proyecto(ID.proyecto.portalCooperativas);
const sinLogros = proyecto(ID.proyecto.catalogoBibliotecas);

const largos = [
  ...turnos.logros,
  {
    id: 'logro-largo',
    descripcion:
      'Reporte mensual de raciones, donaciones recibidas y familias atendidas, listo para presentar en la Secretaría de Desarrollo Social del municipio',
    porcentajeConcrecion: 62.5,
    fecha: '2026-11-01T15:00:00.000Z',
  },
];

/** Modo edición: en la app, la pantalla llama a POST /api/proyectos/:id/logros. Acá se agrega en memoria. */
function ConAlta({ inicial, falla = false }) {
  const [logros, setLogros] = useState(inicial);
  const [agregando, setAgregando] = useState(false);
  const [aviso, setAviso] = useState('');

  function agregar(datos) {
    setAgregando(true);
    setAviso('');
    return new Promise((resolver, rechazar) => {
      setTimeout(() => {
        setAgregando(false);
        if (falla) {
          setAviso('No se pudo guardar el logro. Lo escrito sigue en el formulario.');
          rechazar(new Error('sin conexión'));
          return;
        }
        // El logro nuevo va al final del arreglo (orden de carga) y la lista lo muestra arriba.
        setLogros((actual) => [
          ...actual,
          { id: `nuevo-${actual.length}`, fecha: new Date().toISOString(), ...datos },
        ]);
        setAviso(`Se agregó el logro «${datos.descripcion}».`);
        resolver();
      }, 600);
    });
  }

  return (
    <div className={styles.columna}>
      <LogroList logros={logros} onAgregar={agregar} agregando={agregando} />
      <p role="status" className={styles.nota}>
        {aviso}
      </p>
    </div>
  );
}

export default {
  titulo: 'LogroList',
  grupo: 'Componentes',
  descripcion:
    'Logros de un proyecto con su avance y su fecha, y el progreso total en texto. El alta (modo edición del colectivo) es opcional y avisa por callback.',
  variantes: [
    {
      nombre: 'Solo lectura',
      descripcion: 'Como en la página pública del proyecto.',
      render: () => (
        <div className={styles.columna}>
          <LogroList logros={turnos.logros} porcentajeActual={turnos.porcentajeActual} />
        </div>
      ),
    },
    {
      nombre: 'Proyecto finalizado',
      render: () => (
        <div className={styles.columna}>
          <LogroList logros={finalizado.logros} porcentajeActual={finalizado.porcentajeActual} />
        </div>
      ),
    },
    {
      nombre: 'Sin logros',
      render: () => (
        <div className={styles.columna}>
          <LogroList logros={sinLogros.logros} />
        </div>
      ),
    },
    {
      nombre: 'Modo edición',
      descripcion:
        'Probá enviar vacío o con 140: el error queda junto al campo y el foco va al primero que falla. Con un número menor al avance actual, avisa sin bloquear.',
      render: () => <ConAlta inicial={turnos.logros} />,
    },
    {
      nombre: 'Modo edición sin logros',
      render: () => <ConAlta inicial={[]} />,
    },
    {
      nombre: 'Alta que falla',
      descripcion: 'Si la API falla, lo escrito no se pierde; la pantalla dice qué pasó.',
      render: () => <ConAlta inicial={turnos.logros} falla />,
    },
    {
      nombre: 'Agregando',
      descripcion: 'Mientras la API responde, el botón queda ocupado y dice qué pasa.',
      render: () => (
        <div className={styles.columna}>
          <LogroList logros={turnos.logros} onAgregar={() => {}} agregando />
        </div>
      ),
    },
    {
      nombre: 'Con acciones por logro',
      descripcion: 'La pantalla pone sus botones al pie de cada logro (Corregir, Borrar).',
      render: () => (
        <div className={styles.columna}>
          <LogroList
            logros={turnos.logros}
            accionesDe={(logro) => (
              <>
                <Button variante="contorno">
                  Corregir <span className="visually-hidden">el logro {logro.descripcion}</span>
                </Button>
                <Button variante="contorno">
                  Borrar <span className="visually-hidden">el logro {logro.descripcion}</span>
                </Button>
              </>
            )}
          />
        </div>
      ),
    },
    {
      nombre: 'Textos largos',
      descripcion: 'A 320 px la descripción se parte en líneas y nada desborda.',
      render: () => (
        <div className={styles.columna}>
          <LogroList logros={largos} onAgregar={() => {}} />
        </div>
      ),
    },
  ],
};
