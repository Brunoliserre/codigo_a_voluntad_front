import Button from '../Button/Button.jsx';
import OccupantList, { Participaron } from './OccupantList.jsx';

// Muestras: las personas ya vienen resueltas, como las arma cada pantalla.
const OCUPANTES = [
  { id: 'o1', nombre: 'Valentina Ríos', desde: '2026-03-02' },
  { id: 'o2', nombre: 'Federico Paz', desde: '2026-04-14' },
];

const PARTICIPARON = [
  { id: 'p1', nombre: 'Lucía Benítez', desde: '2025-09-01', hasta: '2026-01-20' },
  { id: 'p2', nombre: 'Persona anónima', anonima: true, desde: '2025-10-10', hasta: '2026-02-03' },
];

const ENLACE_LIBRE = {
  to: { hash: 'perfil-1' },
  texto: 'Ver el perfil para postularte',
  contexto: 'a Frontend',
};

// El bloque de contacto lo dibuja la pantalla (con su estado de carga y de error); acá va una muestra fija.
function ContactoDeMuestra({ nombre }) {
  return (
    <section aria-label={`Contacto de ${nombre}`}>
      <dl style={{ margin: 0 }}>
        <dt>Email (prefiere este medio)</dt>
        <dd style={{ margin: 0 }}>{nombre.split(' ')[0].toLowerCase()}@ejemplo.org</dd>
      </dl>
    </section>
  );
}

const conGestion = (persona) => ({
  ...persona,
  contacto: <ContactoDeMuestra nombre={persona.nombre} />,
  accion: (
    <Button variante="peligro" tamano="chico">
      Desasociar a {persona.nombre}
      <span className="visually-hidden"> del equipo</span>
    </Button>
  ),
});

const columna = { display: 'grid', gap: 'var(--esp-5)', maxWidth: '40rem' };

export default {
  titulo: 'OccupantList',
  grupo: 'Componentes',
  descripcion:
    'Quién ocupa cada lugar de un perfil: la fila con avatar, nombre y meta, el «Lugar libre», la «Persona anónima» y «Participaron». Sirve a la página pública y a la gestión (con contacto y una acción por fila). El título del perfil lo pone la pantalla.',
  variantes: [
    {
      nombre: 'Con ocupantes',
      descripcion: 'Cada persona con «En el equipo desde el ‹fecha›».',
      render: () => (
        <div style={columna}>
          <OccupantList ocupantes={OCUPANTES} />
        </div>
      ),
    },
    {
      nombre: 'Con lugares libres',
      descripcion:
        '`libres` dibuja un «Lugar libre» por lugar sin ocupar; el contorno punteado y el texto lo distinguen de una persona. Con `enlaceLibre`, cada uno lleva el enlace al perfil.',
      render: () => (
        <div style={columna}>
          <OccupantList ocupantes={OCUPANTES.slice(0, 1)} libres={2} enlaceLibre={ENLACE_LIBRE} />
        </div>
      ),
    },
    {
      nombre: 'Perfil sin postulaciones',
      descripcion:
        'Sin `enlaceLibre` y con `textoLibre="Lugar sin ocupar"` (búsqueda cerrada o vencida, proyecto pausado): solo el texto, sin «libre», que se leería como un lugar abierto.',
      render: () => (
        <div style={columna}>
          <OccupantList
            ocupantes={OCUPANTES.slice(0, 1)}
            libres={1}
            textoLibre="Lugar sin ocupar"
          />
        </div>
      ),
    },
    {
      nombre: 'Persona anónima',
      descripcion:
        'D7: ocupa su lugar sin nombre. Va con `anonima: true`; también cuando el nombre no llega de la API pública. Un nombre vacío cae en «Persona del equipo».',
      render: () => (
        <div style={columna}>
          <OccupantList
            ocupantes={[
              { id: 'a1', nombre: 'Persona oculta', anonima: true, desde: '2026-05-05' },
              { id: 'a2', nombre: '', desde: '2026-05-06' },
              OCUPANTES[0],
            ]}
          />
        </div>
      ),
    },
    {
      nombre: 'Nombre con enlace',
      descripcion: 'Con `href` el nombre lleva al perfil público. Las anónimas nunca son enlace.',
      render: () => (
        <div style={columna}>
          <OccupantList
            ocupantes={[
              { ...OCUPANTES[0], href: '/colaboradoras/1' },
              { id: 'a1', nombre: 'Persona oculta', anonima: true, href: '/colaboradoras/2' },
            ]}
          />
        </div>
      ),
    },
    {
      nombre: 'Vacío',
      descripcion: 'Sin ocupantes ni lugares libres: la frase por defecto.',
      render: () => (
        <div style={columna}>
          <OccupantList />
        </div>
      ),
    },
    {
      nombre: 'Vacío sin frase',
      descripcion:
        '`textoVacio={null}`: no dibuja nada. Es para la gestión, que pone su propio EmptyState.',
      render: () => (
        <div style={columna}>
          <p>Debajo no hay nada: la pantalla dibuja su vacío.</p>
          <OccupantList textoVacio={null} />
        </div>
      ),
    },
    {
      nombre: 'Con participaron',
      descripcion:
        'Pública: «Participaron» con su título y la lista a la vista. «Participó del ‹fecha› al ‹fecha›».',
      render: () => (
        <div style={columna}>
          <OccupantList
            ocupantes={OCUPANTES.slice(0, 1)}
            libres={1}
            enlaceLibre={ENLACE_LIBRE}
            participaron={[
              ...PARTICIPARON,
              { id: 'p3', nombre: 'Martín Gómez', hasta: '2026-03-30' },
              { id: 'p4', nombre: 'Rocío Sosa' },
            ]}
          />
        </div>
      ),
    },
    {
      nombre: 'Participaron plegado',
      descripcion:
        'Gestión (decisión 55): el título queda a la vista y la lista va dentro del desplegable cerrado «Ver quiénes participaron (N)».',
      render: () => (
        <div style={columna}>
          <OccupantList
            ocupantes={OCUPANTES.map(conGestion)}
            participaron={PARTICIPARON}
            participaronPlegable
          />
        </div>
      ),
    },
    {
      nombre: 'Gestión con contacto y acción',
      descripcion:
        'Con `contacto` y `accion` cada fila es un <article> rotulado con el nombre. El contacto y el botón los arma la pantalla; el botón dice a quién desasocia.',
      render: () => (
        <div style={columna}>
          <OccupantList ocupantes={OCUPANTES.map(conGestion)} textoVacio={null} />
        </div>
      ),
    },
    {
      nombre: 'Participaron suelto',
      descripcion:
        'El componente `Participaron` aparte, cuando la pantalla lo pone fuera de los perfiles. Con 0 personas no dibuja nada, ni el título. Con `meta` se cambia el texto de cada fila.',
      render: () => (
        <div style={columna}>
          <Participaron
            nivel={3}
            plegable
            participaron={PARTICIPARON.map((persona, i) => ({
              ...persona,
              meta: i === 0 ? 'Participó en Diseño hasta el 20 de enero de 2026' : undefined,
            }))}
          />
          <Participaron participaron={[]} />
          <p>Arriba, el caso de 0 personas no dibuja nada.</p>
        </div>
      ),
    },
    {
      nombre: 'Nombres largos',
      descripcion:
        'Con un nombre larguísimo el texto se parte en renglones y no desborda a 320 px.',
      render: () => (
        <div style={{ ...columna, maxWidth: 'var(--ancho-tarjeta-min)' }}>
          <OccupantList
            ocupantes={[
              {
                id: 'l1',
                nombre: 'María de los Ángeles Fernández de Kirchner-Albornoz Etcheverry',
                desde: '2026-03-02',
                contacto: <ContactoDeMuestra nombre="María de los Ángeles" />,
                accion: (
                  <Button variante="peligro" tamano="chico">
                    Desasociar a María de los Ángeles
                  </Button>
                ),
              },
            ]}
          />
        </div>
      ),
    },
  ],
};
