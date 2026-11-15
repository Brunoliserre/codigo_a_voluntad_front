import { useEffect, useRef, useState } from 'react';
import { errorDeMuestra } from '../../catalogo/estadosDeConsulta.js';
import MuestraDePantalla from '../../catalogo/MuestraDePantalla.jsx';
import { sesionColectivo } from '../../layout/muestras.js';
import ErrorDePantalla from './ErrorDePantalla.jsx';
import ErrorDeRed from './ErrorDeRed.jsx';
import NoExiste from './NoExiste.jsx';
import SesionVencida from './SesionVencida.jsx';
import SinPermiso from './SinPermiso.jsx';

/*
 * Vista de estados de las páginas de error y de la sesión vencida (N-208). Cada variante va en una
 * <MuestraDePantalla> (src/catalogo/MuestraDePantalla.jsx): su propio router, su propia sesión y los encabezados
 * desde <h3> sin ninguna prop de muestra en las pantallas.
 *
 * Cómo se arman las variantes: SIN red. Estas pantallas no piden datos: reciben el error ya armado por props, así
 * que no hace falta un escenario de MSW ni una caché precargada (`red={false}`: nada sale a la red). Los errores son
 * ErrorDeApi reales de `errorDeMuestra` (src/catalogo/estadosDeConsulta.js). El recorrido contra MSW (un hook que
 * falla y la página que lo muestra) lo cubre errores.test.jsx.
 *
 * Qué estados aplican: «con datos», «vacío» y «cargando» no, porque la pantalla no tiene datos. Quedan los de error
 * (404, 403, red y servidor, corte al enviar) y la sesión vencida con y sin ruta de origen.
 *
 * En una pantalla real se usan tal cual: <NoExiste />, <SinPermiso />, <ErrorDePantalla error={error} … />. Una
 * pantalla con datos usa siempre ErrorDePantalla (las tres últimas variantes muestran sus props: `recurso`,
 * `tratar400ComoNoExiste`, `nivelTitulo`, `enfocar` y `red`); la API completa está en su JSDoc.
 */

/** Una muestra sin red de una pantalla de error: su ruta es la de la app y no pide nada a la API. */
function Muestra({ ruta = '/', usuario, children }) {
  return (
    <MuestraDePantalla ruta={ruta} usuario={usuario} red={false}>
      {children}
    </MuestraDePantalla>
  );
}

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
      render: () => (
        <Muestra>
          <NoExiste />
        </Muestra>
      ),
    },
    {
      nombre: 'No existe un recurso',
      descripcion:
        'Con título, texto y caminos de vuelta propios, para una pantalla concreta: «No encontramos este proyecto».',
      render: () => (
        <Muestra>
          <NoExiste
            titulo="No encontramos este proyecto"
            descripcion="Puede que el colectivo lo haya eliminado o que el enlace esté incompleto."
            acciones={[
              { texto: 'Explorar proyectos', href: '/proyectos' },
              { texto: 'Ir al inicio', href: '/' },
            ]}
          />
        </Muestra>
      ),
    },
    {
      nombre: 'Sin permiso (403)',
      descripcion:
        'Reemplaza a la pantalla sin cambiar la URL. Sin sesión, «Ir al inicio» lleva a la portada.',
      render: () => (
        <Muestra>
          <SinPermiso />
        </Muestra>
      ),
    },
    {
      nombre: 'Sin permiso con sesión',
      descripcion: 'Con la sesión de un colectivo, «Ir al inicio» lleva a Mis proyectos (D28).',
      render: () => (
        <Muestra usuario={sesionColectivo}>
          <SinPermiso />
        </Muestra>
      ),
    },
    {
      nombre: 'Error de red',
      descripcion:
        'Reemplaza a la pantalla cuando no hay nada que mostrar. «Reintentar» tarda 1,5 s en esta muestra y el error sigue.',
      render: () => (
        <Muestra>
          <ConReintento error={errorDeMuestra.red()} variante="pagina" />
        </Muestra>
      ),
    },
    {
      nombre: 'Error del servidor',
      descripcion: 'Un 500: la frase de error inesperado, sin código ni número de estado.',
      render: () => (
        <Muestra>
          <ConReintento error={errorDeMuestra.delServidor()} variante="pagina" />
        </Muestra>
      ),
    },
    {
      nombre: 'Error de red en un aviso',
      descripcion:
        'Una parte de la pantalla falla y el resto sigue a la vista (Banner con «Reintentar»). Aparece al fallar: en la app es role="alert".',
      render: () => (
        <Muestra>
          <ConReintento error={errorDeMuestra.red()} variante="banner" />
        </Muestra>
      ),
    },
    {
      nombre: 'Corte al enviar',
      descripcion:
        'Se cortó la conexión al guardar: no se afirma que se guardó ni que no, y se dice cómo comprobarlo.',
      render: () => (
        <Muestra>
          <ConReintento error={errorDeMuestra.corteAlEnviar()} variante="banner" />
        </Muestra>
      ),
    },
    {
      nombre: 'Sesión vencida con ruta de origen',
      descripcion:
        '/sesion-vencida?volver=/mis-proyectos/7/equipo. «Ingresar de nuevo» lleva a /ingresar?volver=… y el texto promete volver a esa página.',
      render: () => (
        <Muestra ruta="/sesion-vencida?volver=%2Fmis-proyectos%2F7%2Fequipo">
          <SesionVencida />
        </Muestra>
      ),
    },
    {
      nombre: 'Sesión vencida sin ruta de origen',
      descripcion:
        'Sin ?volver=, o con uno que no es una ruta interna del sitio: el botón lleva a /ingresar y el texto no promete volver a ningún lado.',
      render: () => (
        <Muestra ruta="/sesion-vencida?volver=%2F%2Fsitio-malo.example">
          <SesionVencida />
        </Muestra>
      ),
    },
    {
      nombre: 'ErrorDePantalla: id inválido (400)',
      descripcion:
        'Una pantalla pedida por id de la URL: <ErrorDePantalla error={error} recurso="este proyecto" tratar400ComoNoExiste />. El 400 de un id con forma inválida se muestra como no existe; sin la prop, iría a error de red con su frase.',
      render: () => (
        <Muestra ruta="/proyectos/..%2Fhabilidades">
          <ErrorDePantalla
            error={errorDeMuestra.conEstado(400)}
            recurso="este proyecto"
            tratar400ComoNoExiste
          />
        </Muestra>
      ),
    },
    {
      nombre: 'ErrorDePantalla dentro de una sección',
      descripcion:
        'El error ocupa una sección, debajo del <h1> de la pantalla: nivelTitulo={2} (el nivel en la app) y enfocar={false}. La regla es la misma: 401 sesión vencida, 403 sin permiso, 404 no existe, el resto error de red.',
      render: () => (
        <Muestra ruta="/mensajes?pagina=2" usuario={sesionColectivo}>
          <ErrorDePantalla
            error={errorDeMuestra.sinPermiso()}
            recurso="esta bandeja"
            nivelTitulo={2}
            enfocar={false}
          />
        </Muestra>
      ),
    },
    {
      nombre: 'ErrorDePantalla con la red en un aviso',
      descripcion:
        'red={{ variante: "banner" }}: un 5xx o la red caída van en un aviso con «Reintentar» y el resto de la pantalla sigue a la vista; un 401, 403 o 404 igual reemplazan la sección.',
      render: () => (
        <Muestra>
          <ErrorDePantalla
            error={errorDeMuestra.delServidor()}
            recurso="tus mensajes"
            onReintentar={() => {}}
            red={{ variante: 'banner', anuncio: 'ninguno' }}
          />
        </Muestra>
      ),
    },
  ],
};
