import { useState } from 'react';
import { Link } from 'react-router-dom';
import Banner from './Banner.jsx';

function ReintentarQueTarda() {
  const [reintentando, setReintentando] = useState(false);
  return (
    <Banner
      titulo="No pudimos cargar el proyecto"
      onReintentar={() => {
        setReintentando(true);
        setTimeout(() => setReintentando(false), 1500);
      }}
      reintentando={reintentando}
      anuncio="ninguno"
      acciones={<Link to="/">Volver al inicio</Link>}
    >
      <p>Puede ser un problema de conexión o del servidor. Revisá tu conexión y probá de nuevo.</p>
    </Banner>
  );
}

export default {
  titulo: 'Banner',
  grupo: 'Componentes',
  descripcion:
    'Errores y avisos que afectan a toda la pantalla: qué pasó, qué hacer y, si corresponde, «Reintentar».',
  variantes: [
    {
      nombre: 'Error de red',
      descripcion: 'Aparece al fallar una carga o un envío: role="alert".',
      render: () => (
        <Banner titulo="No pudimos conectarnos con el servidor" onReintentar={() => {}}>
          <p>
            Puede ser la conexión o el servidor, que a veces tarda en arrancar. Lo que escribiste
            sigue acá.
          </p>
        </Banner>
      ),
    },
    {
      nombre: 'Corte de conexión al enviar',
      descripcion:
        'Nunca afirma que se guardó ni que no: dice «No sabemos si se guardó» y cómo comprobarlo (lineamientos, sección 4).',
      render: () => (
        <Banner
          titulo="No sabemos si se guardó tu postulación"
          onReintentar={() => {}}
          textoReintentar="Volver a intentar"
          acciones={<Link to="/">Revisar en Mi actividad</Link>}
        >
          <p>
            Se cortó la conexión mientras la enviábamos. Antes de volver a intentar, revisá en Mi
            actividad si figura. Si no está, volvé a intentar: lo que elegiste se conserva.
          </p>
        </Banner>
      ),
    },
    {
      nombre: 'Reintentando',
      descripcion:
        'Al tocar «Reintentar» el botón dice «Reintentando…» durante un segundo y medio. Este banner estaba desde el principio: anuncio="ninguno".',
      render: () => <ReintentarQueTarda />,
    },
    {
      nombre: 'Aviso',
      descripcion: 'Información que no interrumpe: role="status".',
      render: () => (
        <Banner tipo="aviso" titulo="Tu sesión venció">
          <p>
            Por seguridad, las sesiones se cierran pasado un tiempo. Ingresá de nuevo para seguir.
          </p>
        </Banner>
      ),
    },
    {
      nombre: 'Aviso con una salida',
      render: () => (
        <Banner
          tipo="aviso"
          titulo="Este perfil tiene el cupo completo"
          acciones={<Link to="/">Ver los otros perfiles</Link>}
        >
          <p>
            Todos los lugares de Back-end están ocupados, así que no recibe postulaciones mientras
            no se libere uno.
          </p>
        </Banner>
      ),
    },
    {
      nombre: 'Error con una lista',
      descripcion:
        'Resumen de errores de un formulario. En la pantalla va con enfocar: recibe el foco al aparecer y por eso no es región viva. Acá no toma el foco, para no mover el del catálogo.',
      render: () => (
        <Banner titulo="Revisá estos datos antes de seguir" anuncio="ninguno">
          <ul>
            <li>
              <a href="#email">Escribí un email con el formato nombre@ejemplo.com</a>
            </li>
            <li>
              <a href="#clave">La contraseña tiene que tener 8 caracteres o más</a>
            </li>
          </ul>
        </Banner>
      ),
    },
    {
      nombre: 'Textos largos',
      descripcion: 'Para revisar el desborde a 320 px y con el texto al 200 %.',
      render: () => (
        <Banner
          titulo="No pudimos guardar los cambios del proyecto «Sistema de turnos y seguimiento para la biblioteca popular del barrio»"
          onReintentar={() => {}}
          textoReintentar="Volver a intentar guardar los cambios"
          acciones={<Link to="/">Volver al listado de mis proyectos sin guardar</Link>}
        >
          <p>
            Puede ser un problema de conexión o del servidor. Lo que escribiste en la descripción,
            los perfiles buscados y los logros sigue en el formulario: no se perdió nada de lo que
            cargaste.
          </p>
        </Banner>
      ),
    },
  ],
};
