import { useEffect, useRef, useState } from 'react';
import ErrorPage from './ErrorPage.jsx';

// En /catalogo la vista ya tiene su <h1>: cada variante ya tiene su <h2>: las muestras usan nivelTitulo={3} (el contrato del catálogo no admite otro h2 adentro) y enfocar={false} para no robar el foco.
// En una pantalla real se usa <ErrorPage tipo="…" /> tal cual.

// «Reintentar» de verdad: queda en «Reintentando…» un par de segundos y vuelve, como con isFetching del hook.
function ConReintento({ tipo }) {
  const [reintentando, setReintentando] = useState(false);
  const temporizador = useRef(null);
  useEffect(() => () => clearTimeout(temporizador.current), []);

  function reintentar() {
    setReintentando(true);
    temporizador.current = setTimeout(() => setReintentando(false), 2000);
  }

  return (
    <ErrorPage
      tipo={tipo}
      onReintentar={reintentar}
      reintentando={reintentando}
      nivelTitulo={3}
      enfocar={false}
    />
  );
}

export default {
  titulo: 'ErrorPage',
  grupo: 'Componentes',
  descripcion:
    'Página de error: qué pasó y un camino de vuelta. Pone el h1 y le da el foco al montarse. Recibe el tipo, lo que falló (recurso) y, si hace falta, sus acciones: enlaces o botones como «Reintentar».',
  variantes: [
    {
      nombre: 'No existe',
      descripcion: 'El 404. Sugiere ir a Explorar.',
      render: () => <ErrorPage tipo="no-existe" nivelTitulo={3} enfocar={false} />,
    },
    {
      nombre: 'No existe un recurso concreto',
      descripcion: 'recurso="este proyecto": el título y la frase hablan del proyecto.',
      render: () => (
        <ErrorPage tipo="no-existe" recurso="este proyecto" nivelTitulo={3} enfocar={false} />
      ),
    },
    {
      nombre: 'Sin permiso',
      descripcion: 'El 403. El rol no puede ver esta página.',
      render: () => <ErrorPage tipo="sin-permiso" nivelTitulo={3} enfocar={false} />,
    },
    {
      nombre: 'Sin permiso sobre un recurso concreto',
      descripcion:
        'recurso="este proyecto": el 403 de un proyecto, sin quedar en el texto genérico de la página.',
      render: () => (
        <ErrorPage tipo="sin-permiso" recurso="este proyecto" nivelTitulo={3} enfocar={false} />
      ),
    },
    {
      nombre: 'Sesión vencida',
      descripcion:
        'El 401. Lleva al login (la ruta la arma quien conecta la sesión) y dice que después se vuelve a la página de origen.',
      render: () => (
        <ErrorPage
          tipo="sesion-vencida"
          rutaIngreso="/ingresar?volver=%2Fproyectos%2F7"
          nivelTitulo={3}
          enfocar={false}
        />
      ),
    },
    {
      nombre: 'Error de red con Reintentar',
      descripcion:
        'tipo="red" con onReintentar: «Reintentar» es un botón y es la acción principal. Tocalo: queda en «Reintentando…» mientras dura (reintentando).',
      render: () => <ConReintento tipo="red" />,
    },
    {
      nombre: 'Reintentando',
      descripcion:
        'reintentando={true}: el botón dice «Reintentando…», no responde y no cambia de ancho.',
      render: () => (
        <ErrorPage
          tipo="red"
          onReintentar={() => {}}
          reintentando
          nivelTitulo={3}
          enfocar={false}
        />
      ),
    },
    {
      nombre: 'Error de red sin Reintentar',
      descripcion: 'Sin onReintentar queda solo «Ir al inicio», como principal.',
      render: () => <ErrorPage tipo="red" nivelTitulo={3} enfocar={false} />,
    },
    {
      nombre: 'Error del servidor',
      descripcion: 'tipo="servidor" con recurso="tus postulaciones" y Reintentar.',
      render: () => (
        <ErrorPage
          tipo="servidor"
          recurso="tus postulaciones"
          onReintentar={() => {}}
          nivelTitulo={3}
          enfocar={false}
        />
      ),
    },
    {
      nombre: 'Error inesperado',
      descripcion: 'tipo="inesperado": la página falló al dibujarse. Inicio y Explorar.',
      render: () => <ErrorPage tipo="inesperado" nivelTitulo={3} enfocar={false} />,
    },
    {
      nombre: 'Acciones mezcladas',
      descripcion:
        'acciones con enlaces y botones. principal: true marca la principal aunque no sea la primera; las demás van de contorno.',
      render: () => (
        <ErrorPage
          tipo="servidor"
          nivelTitulo={3}
          enfocar={false}
          acciones={[
            { texto: 'Volver a cargar', onClick: () => {} },
            { texto: 'Ir a Mis proyectos', href: '/mis-proyectos', principal: true },
            { texto: 'Ir al inicio', href: '/' },
          ]}
        />
      ),
    },
    {
      nombre: 'Botón propio cargando',
      descripcion: 'Una acción botón con cargando y textoCargando propios.',
      render: () => (
        <ErrorPage
          tipo="servidor"
          nivelTitulo={3}
          enfocar={false}
          acciones={[
            {
              texto: 'Volver a cargar',
              onClick: () => {},
              cargando: true,
              textoCargando: 'Volviendo a cargar…',
            },
            { texto: 'Ir al inicio', href: '/' },
          ]}
        />
      ),
    },
    {
      nombre: 'Sin encabezado',
      descripcion:
        'sinEncabezado: para una pantalla que ya tiene su título. El error no agrega encabezado: su título va en un párrafo destacado debajo del de la pantalla.',
      render: () => (
        <section aria-labelledby="muestra-error-sin-encabezado">
          <h3 id="muestra-error-sin-encabezado">Feria de la vendimia solidaria</h3>
          <ErrorPage tipo="sin-permiso" recurso="este proyecto" sinEncabezado enfocar={false} />
        </section>
      ),
    },
    {
      nombre: 'Con texto y enlaces propios',
      descripcion: 'Para una pantalla concreta, como el proyecto que ya no existe.',
      render: () => (
        <ErrorPage
          nivelTitulo={3}
          enfocar={false}
          titulo="No encontramos este proyecto"
          descripcion="Puede que el colectivo lo haya eliminado o que el enlace esté incompleto."
          acciones={[{ texto: 'Explorar proyectos', href: '/proyectos' }]}
        />
      ),
    },
    {
      nombre: 'Textos largos',
      descripcion: 'Para revisar que no desborde a 320 px ni con el texto al 200 %.',
      render: () => (
        <ErrorPage
          nivelTitulo={3}
          enfocar={false}
          titulo="No encontramos el proyecto de registro de raciones y donaciones del comedor comunitario"
          descripcion="Puede que el colectivo lo haya eliminado, que el enlace que seguiste esté incompleto o que lo hayan cambiado de nombre hace poco. Probá buscándolo desde Explorar proyectos."
          acciones={[
            { texto: 'Explorar proyectos que buscan colaboración', href: '/proyectos' },
            { texto: 'Volver a intentar la carga de la página', onClick: () => {} },
            { texto: 'Ir al inicio', href: '/' },
          ]}
        />
      ),
    },
  ],
};
