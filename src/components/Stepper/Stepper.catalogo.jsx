import { useState } from 'react';
import { colaboradoras, habilidades, proyectos, usuarios } from '../../mocks/fixtures/index.js';
import Button from '../Button/Button.jsx';
import Field from '../Field/Field.jsx';
import Stepper from './Stepper.jsx';

const ana = colaboradoras[0];
const correoDeAna = usuarios.find((usuario) => usuario.colaboradoraId === ana.id)?.email ?? '';
const habilidadesDeAna = habilidades
  .filter((habilidad) => ana.habilidadIds.includes(habilidad.id))
  .map((habilidad) => habilidad.titulo)
  .join(', ');
const proyecto = proyectos[0];

const esperar = (ms) => new Promise((resolver) => setTimeout(resolver, ms));

function Resumen({ irAPaso }) {
  return (
    <dl>
      <dt>Correo electrónico</dt>
      <dd>{correoDeAna}</dd>
      <dt>Cómo te ven</dt>
      <dd>{ana.nickname}</dd>
      <dt>Habilidades</dt>
      <dd>{habilidadesDeAna}</dd>
      <dd>
        <Button variante="sutil" tamano="chico" onClick={() => irAPaso(2)}>
          Editar el perfil
        </Button>
      </dd>
    </dl>
  );
}

const pasosRegistro = [
  {
    titulo: 'Tu cuenta',
    rotulo: 'Cuenta',
    textoSiguiente: 'Siguiente: tu perfil',
    contenido: (
      <Field
        etiqueta="Correo electrónico"
        type="email"
        defaultValue={correoDeAna}
        ayuda="Con este correo vas a ingresar."
      />
    ),
  },
  {
    titulo: 'Tu perfil',
    rotulo: 'Perfil',
    textoSiguiente: 'Siguiente: revisar los datos',
    contenido: (
      <Field
        etiqueta="Presentación"
        multilinea
        opcional
        defaultValue={ana.presentacion}
        ayuda="La ven los colectivos cuando te postulás."
      />
    ),
  },
  { titulo: 'Revisá y confirmá', rotulo: 'Resumen', contenido: Resumen },
];

const pasosProyecto = [
  {
    titulo: 'Datos del proyecto',
    rotulo: 'Proyecto',
    textoSiguiente: 'Siguiente: revisar el proyecto',
    contenido: <Field etiqueta="Título del proyecto" defaultValue={proyecto.titulo} />,
  },
  {
    titulo: 'Revisá el proyecto antes de publicarlo',
    rotulo: 'Resumen',
    contenido: (
      <dl>
        <dt>Título</dt>
        <dd>{proyecto.titulo}</dd>
      </dl>
    ),
  },
];

function Registro(props) {
  return (
    <Stepper
      pasos={pasosRegistro}
      etiqueta="Pasos para crear la cuenta"
      textoTerminar="Crear la cuenta"
      textoTerminando="Creando la cuenta…"
      onTerminar={() => esperar(1200)}
      {...props}
    />
  );
}

function ConErrorAlAvanzar() {
  return (
    <Registro
      onSiguiente={async () => {
        await esperar(800);
        throw new Error('sin conexión');
      }}
    />
  );
}

function ConValidacion() {
  const [correo, setCorreo] = useState('');
  const [error, setError] = useState(null);
  const pasos = [
    {
      ...pasosRegistro[0],
      contenido: (
        <Field
          id="catalogo-stepper-correo"
          etiqueta="Correo electrónico"
          type="email"
          value={correo}
          onChange={(evento) => setCorreo(evento.target.value)}
          error={error}
        />
      ),
    },
    ...pasosRegistro.slice(1),
  ];
  return (
    <Registro
      pasos={pasos}
      onSiguiente={(paso) => {
        if (paso !== 1 || correo.includes('@')) {
          setError(null);
          return true;
        }
        setError('Escribí tu correo completo, por ejemplo nombre@ejemplo.org.');
        document.getElementById('catalogo-stepper-correo')?.focus();
        return false;
      }}
    />
  );
}

export default {
  titulo: 'Stepper',
  grupo: 'Componentes',
  descripcion:
    'Formulario por pasos para el registro (D20) y el alta de proyecto: hasta 3 pasos, «Paso N de M» y resumen con el botón final. La postulación no lleva pasos (D8).',
  variantes: [
    {
      nombre: '3 pasos',
      descripcion: 'El registro: cuenta, perfil y resumen. Atrás conserva lo escrito.',
      render: () => <Registro />,
    },
    {
      nombre: '2 pasos',
      descripcion: 'El alta de proyecto: los datos y el resumen.',
      render: () => (
        <Stepper
          pasos={pasosProyecto}
          etiqueta="Pasos para publicar el proyecto"
          textoTerminar="Publicar el proyecto"
          textoTerminando="Publicando el proyecto…"
          onTerminar={() => esperar(1200)}
        />
      ),
    },
    {
      nombre: 'En el resumen',
      descripcion: 'Los dos primeros pasos completos (✓) y el botón final dice qué pasa.',
      render: () => <Registro pasoInicial={3} />,
    },
    {
      nombre: 'Con error al avanzar',
      descripcion: 'onSiguiente falla (sin conexión): no avanza y lo escrito sigue ahí.',
      render: () => <ConErrorAlAvanzar />,
    },
    {
      nombre: 'Validación de la pantalla',
      descripcion:
        'onSiguiente devuelve false: la pantalla muestra el error junto al campo y le lleva el foco.',
      render: () => <ConValidacion />,
    },
    {
      nombre: 'No se puede avanzar',
      descripcion: 'puedeAvanzar en false: el botón sigue alcanzable con Tab y dice por qué.',
      render: () => (
        <Registro
          puedeAvanzar={false}
          motivoNoAvanza="Para seguir, completá el correo electrónico con el que vas a ingresar."
        />
      ),
    },
    {
      nombre: 'Error de la pantalla en el último paso',
      descripcion: 'Un error con frase propia (un 409) lo pasa la pantalla con `error`.',
      render: () => (
        <Registro
          pasoInicial={3}
          error="Ya hay una cuenta con ese correo"
          detalleError="Ingresá con ese correo o volvé al paso 1 para usar otro distinto."
        />
      ),
    },
    {
      nombre: 'Textos largos',
      descripcion: 'Rótulos y títulos largos para probar el desborde a 320 px.',
      render: () => (
        <Stepper
          etiqueta="Pasos para registrar el colectivo"
          textoTerminar="Crear la cuenta del colectivo y publicar el perfil"
          pasos={[
            {
              titulo: 'Datos de la organización comunitaria que coordina los proyectos',
              rotulo: 'Organización comunitaria',
              textoSiguiente: 'Siguiente: personas responsables de la coordinación',
              contenido: <Field etiqueta="Nombre del colectivo" />,
            },
            {
              titulo: 'Personas responsables de la coordinación de los proyectos',
              rotulo: 'Responsables de la coordinación',
              contenido: <Field etiqueta="Nombre y apellido" />,
            },
            {
              titulo: 'Revisá todos los datos antes de crear la cuenta',
              rotulo: 'Resumen de todos los datos',
              contenido: <p>Revisá que los datos estén bien antes de crear la cuenta.</p>,
            },
          ]}
        />
      ),
    },
  ],
};
