import { useEffect, useRef, useState } from 'react';
import { ErrorDeApi } from '../../api/cliente.js';
import { sesionColectivo } from '../../layout/muestras.js';
import { CodigoDeError, FRASES, fraseDeError } from '../../lib/errores.js';
import SesionProvider from '../../sesion/SesionProvider.jsx';
import ErrorDeRed from './ErrorDeRed.jsx';
import NoExiste from './NoExiste.jsx';
import SesionVencida from './SesionVencida.jsx';
import SinPermiso from './SinPermiso.jsx';

/*
 * Vista de estados de las páginas de error y de la sesión vencida (N-208).
 *
 * Cómo se arman las variantes: SIN red. Estas pantallas no piden datos: reciben el error ya armado por props, así
 * que no hace falta un escenario de MSW (`worker.use`) ni una caché precargada, y ninguna variante depende de otra
 * ni del orden en que se abren (todas se montan a la vez en la misma vista y un `worker.use` compartido las
 * pisaría). Los errores son ErrorDeApi armados a mano con las frases de src/lib/errores.js. El recorrido contra
 * MSW (un hook que falla y la página que lo muestra) lo cubre errores.test.jsx.
 *
 * Qué estados aplican: «con datos», «vacío» y «cargando» no, porque la pantalla no tiene datos. Quedan los de error
 * (404, 403, red y servidor, corte al enviar) y la sesión vencida con y sin ruta de origen.
 *
 * En /catalogo la vista ya tiene su <h1> y un <h2> por variante: las muestras usan nivelTitulo={3}, enfocar={false}
 * (no le roban el foco a la vista) y tituloPestana={null} (no pisan el título de la pestaña del catálogo).
 * En una pantalla real se usan tal cual: <NoExiste />, <SinPermiso />, <ErrorDePantalla error={error} … />.
 */

const MUESTRA = { nivelTitulo: 3, enfocar: false, tituloPestana: null };

const errorDeRed = new ErrorDeApi({
  status: null,
  codigo: null,
  frase: FRASES.RED,
  sinRespuesta: true,
  cuerpo: null,
});

const errorDelServidor = new ErrorDeApi({
  status: 500,
  codigo: CodigoDeError.ERROR_INTERNO,
  frase: fraseDeError({ codigo: CodigoDeError.ERROR_INTERNO, status: 500 }),
  sinRespuesta: false,
  cuerpo: null,
});

const corteAlEnviar = new ErrorDeApi({
  status: null,
  codigo: null,
  frase: FRASES.CORTE_AL_ENVIAR,
  sinRespuesta: true,
  cuerpo: null,
});

/** Un «Reintentar» que tarda: el botón pasa a «Reintentando…» y, como la muestra no pide nada, el error sigue. */
function ConReintento({ error, variante }) {
  const [reintentando, setReintentando] = useState(false);
  const temporizador = useRef(null);
  useEffect(() => () => clearTimeout(temporizador.current), []);

  function reintentar() {
    setReintentando(true);
    temporizador.current = setTimeout(() => setReintentando(false), 1500);
  }

  return (
    <ErrorDeRed
      variante={variante}
      error={error}
      onReintentar={reintentar}
      reintentando={reintentando}
      anuncio={variante === 'banner' ? 'ninguno' : undefined}
      {...MUESTRA}
    />
  );
}

export default {
  titulo: 'Páginas de error y sesión vencida',
  grupo: 'Pantallas',
  descripcion:
    'N-208: 404, 403, error de red o del servidor y sesión vencida. Cada una dice qué pasó y ofrece un camino de vuelta. Sin datos que pedir: no hay variantes de con datos, vacío ni cargando.',
  variantes: [
    {
      nombre: 'No existe (404)',
      descripcion:
        'La ruta comodín (NotFoundPage) y cualquier recurso que no existe. Lleva a Explorar y al inicio.',
      render: () => <NoExiste {...MUESTRA} />,
    },
    {
      nombre: 'No existe un recurso',
      descripcion:
        'Con título, texto y caminos de vuelta propios, para una pantalla concreta: «No encontramos este proyecto».',
      render: () => (
        <NoExiste
          {...MUESTRA}
          titulo="No encontramos este proyecto"
          descripcion="Puede que el colectivo lo haya eliminado o que el enlace esté incompleto."
          acciones={[
            { texto: 'Explorar proyectos', href: '/proyectos' },
            { texto: 'Ir al inicio', href: '/' },
          ]}
        />
      ),
    },
    {
      nombre: 'Sin permiso (403)',
      descripcion:
        'Reemplaza a la pantalla sin cambiar la URL. Sin sesión, «Ir al inicio» lleva a la portada.',
      render: () => <SinPermiso {...MUESTRA} />,
    },
    {
      nombre: 'Sin permiso con sesión',
      descripcion: 'Con la sesión de un colectivo, «Ir al inicio» lleva a Mis proyectos (D28).',
      render: () => (
        <SesionProvider usuario={sesionColectivo}>
          <SinPermiso {...MUESTRA} />
        </SesionProvider>
      ),
    },
    {
      nombre: 'Error de red',
      descripcion:
        'Reemplaza a la pantalla cuando no hay nada que mostrar. «Reintentar» tarda 1,5 s en esta muestra y el error sigue.',
      render: () => <ConReintento error={errorDeRed} variante="pagina" />,
    },
    {
      nombre: 'Error del servidor',
      descripcion: 'Un 500: la frase de error inesperado, sin código ni número de estado.',
      render: () => <ConReintento error={errorDelServidor} variante="pagina" />,
    },
    {
      nombre: 'Error de red en un aviso',
      descripcion:
        'Una parte de la pantalla falla y el resto sigue a la vista (Banner con «Reintentar»). Aparece al fallar: en la app es role="alert".',
      render: () => <ConReintento error={errorDeRed} variante="banner" />,
    },
    {
      nombre: 'Corte al enviar',
      descripcion:
        'Se cortó la conexión al guardar: no se afirma que se guardó ni que no, y se dice cómo comprobarlo.',
      render: () => <ConReintento error={corteAlEnviar} variante="banner" />,
    },
    {
      nombre: 'Sesión vencida con ruta de origen',
      descripcion:
        '/sesion-vencida?volver=/mis-proyectos/7/equipo. «Ingresar de nuevo» lleva a /ingresar?volver=… y el texto promete volver a esa página.',
      render: () => <SesionVencida {...MUESTRA} volver="/mis-proyectos/7/equipo" />,
    },
    {
      nombre: 'Sesión vencida sin ruta de origen',
      descripcion:
        'Sin ?volver=, o con uno que no es una ruta interna del sitio: el botón lleva a /ingresar y el texto no promete volver a ningún lado.',
      render: () => <SesionVencida {...MUESTRA} volver="//sitio-malo.example" />,
    },
  ],
};
