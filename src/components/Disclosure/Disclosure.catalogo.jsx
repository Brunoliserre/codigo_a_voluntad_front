import Disclosure from './Disclosure.jsx';

export default {
  titulo: 'Disclosure',
  grupo: 'Componentes',
  descripcion:
    '«Ver más» con <details> y <summary> nativos. El resumen mide 48 px de alto y su flecha gira al abrir: el estado se ve por la forma. Funciona con Tab, Enter y Espacio.',
  variantes: [
    {
      nombre: 'Cerrado',
      render: () => (
        <Disclosure titulo="De qué se trata, horarios y enlaces">
          <p>
            Hoy las raciones se anotan en un cuaderno. El comedor quiere saber cuántas porciones
            sirve por día y qué donaciones entran.
          </p>
          <p>El equipo se reúne por videollamada los jueves a las 19 h.</p>
        </Disclosure>
      ),
    },
    {
      nombre: 'Abierto',
      descripcion: 'Con abiertoInicial. Después manda la persona.',
      render: () => (
        <Disclosure titulo="Qué incluye el perfil" abiertoInicial>
          <ul>
            <li>Cargar y consultar las raciones servidas por día.</li>
            <li>Registrar las donaciones que entran.</li>
          </ul>
        </Disclosure>
      ),
    },
    {
      nombre: 'Varios seguidos',
      descripcion: 'Cada uno se abre por su cuenta.',
      render: () => (
        <div style={{ display: 'grid', gap: 'var(--esp-2)' }}>
          <Disclosure titulo="Horarios">
            <p>Los jueves a las 19 h, por videollamada.</p>
          </Disclosure>
          <Disclosure titulo="Enlaces">
            <p>El repositorio del código y el sitio en producción.</p>
          </Disclosure>
        </div>
      ),
    },
    {
      nombre: 'Título largo',
      descripcion: 'Para revisar que el texto pase a otra línea sin tapar la flecha a 320 px.',
      render: () => (
        <Disclosure titulo="De qué se trata el proyecto, cuándo nos reunimos, qué dedicación se espera y dónde están los enlaces al repositorio y al sitio en producción">
          <p>Texto de ejemplo del contenido plegado.</p>
        </Disclosure>
      ),
    },
  ],
};
